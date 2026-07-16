from fastapi import FastAPI, APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import bcrypt
import httpx
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import List, Optional, Annotated
from pydantic import BaseModel, Field
from jose import jwt, JWTError

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALG = "HS256"
JWT_EXPIRES_MINUTES = 60 * 24 * 7  # 7 days

PUSH_BASE_URL = "https://integrations.emergentagent.com"
PUSH_KEY = os.environ.get("EMERGENT_PUSH_KEY", "placeholder")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

_push_client = httpx.AsyncClient(
    base_url=PUSH_BASE_URL,
    headers={"X-Push-Key": PUSH_KEY},
    timeout=10.0,
)

app = FastAPI(title="ClassHub API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


# ==================== Security helpers ====================
def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode("utf-8"), h.encode("utf-8"))
    except Exception:
        return False


def create_token(subject: str, role: str, uid: str) -> str:
    payload = {
        "sub": subject,
        "role": role,
        "uid": uid,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=JWT_EXPIRES_MINUTES),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


oauth2 = OAuth2PasswordBearer(tokenUrl="/api/auth/admin/login", auto_error=False)


async def get_current_user(token: Annotated[Optional[str], Depends(oauth2)]):
    if not token:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing token")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except JWTError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token")
    return {"sub": payload.get("sub"), "role": payload.get("role"), "uid": payload.get("uid")}


async def require_admin(u=Depends(get_current_user)):
    if u["role"] != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin only")
    return u


async def require_student(u=Depends(get_current_user)):
    if u["role"] not in ("student", "cr"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Student only")
    return u


async def require_admin_or_cr(u=Depends(get_current_user)):
    if u["role"] not in ("admin", "cr"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin or CR only")
    return u


# ==================== Models ====================
class LoginStudentReq(BaseModel):
    student_id: str
    password: Optional[str] = None  # optional now, not enforced


class LoginAdminReq(BaseModel):
    username: str
    password: str


class TokenResp(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user: dict


class StudentCreate(BaseModel):
    student_id: str
    name: str
    email: Optional[str] = None
    course: Optional[str] = "B.Tech CSE"
    semester: Optional[int] = 1
    phone: Optional[str] = None
    password: str = "student123"  # legacy, no longer required for login
    is_cr: Optional[bool] = False  # Class Representative flag
    cr_role: Optional[str] = None  # "CR" | "DC" | null


class StudentUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    course: Optional[str] = None
    semester: Optional[int] = None
    phone: Optional[str] = None
    photo_base64: Optional[str] = None


class TeacherCreate(BaseModel):
    name: str
    email: Optional[str] = None
    subject: str
    phone: Optional[str] = None


class NoticeCreate(BaseModel):
    title: str
    body: str
    category: Optional[str] = "General"


class NoteCreate(BaseModel):
    title: str
    subject: str
    description: Optional[str] = None
    pdf_base64: str  # base64 encoded PDF


class EventCreate(BaseModel):
    title: str
    description: Optional[str] = None
    date: str  # ISO
    location: Optional[str] = None


class TimetableSlot(BaseModel):
    day: str  # Mon, Tue, ...
    start_time: str  # "09:00"
    end_time: str
    subject: str
    room: Optional[str] = None
    teacher: Optional[str] = None


class AssignmentCreate(BaseModel):
    title: str
    subject: str
    description: Optional[str] = None
    due_date: str


class ExamCreate(BaseModel):
    subject: str
    date: str
    time: Optional[str] = None
    room: Optional[str] = None


class ResultCreate(BaseModel):
    student_id: str
    subject: str
    marks: float
    max_marks: float = 100
    grade: Optional[str] = None
    exam_name: Optional[str] = "Semester Exam"


class AttendanceMark(BaseModel):
    student_id: str
    subject: str
    date: str
    present: bool


class RegisterPushBody(BaseModel):
    user_id: str
    platform: str
    device_token: str


def _clean(doc: dict) -> dict:
    if doc and "_id" in doc:
        doc.pop("_id", None)
    return doc


# ==================== Push helper ====================
async def send_push(recipients: List[str], data: dict):
    if not recipients:
        return
    if "title" not in data or "message" not in data:
        return
    try:
        payload = {"recipients": recipients[:100], "data": data}
        resp = await _push_client.post("/api/v1/push/trigger", json=payload)
        if resp.status_code >= 400:
            logger.warning(f"Push relay non-2xx: {resp.status_code} {resp.text[:200]}")
    except Exception as e:
        logger.warning(f"Push failed (non-blocking): {e}")


async def notify_all_students(title: str, message: str, action_url: Optional[str] = None):
    students = await db.students.find({}, {"_id": 0, "student_id": 1}).to_list(1000)
    recipients = [s["student_id"] for s in students]
    data = {"title": title, "message": message}
    if action_url:
        data["action_url"] = action_url
    await send_push(recipients, data)


# ==================== Auth ====================
@api.post("/auth/student/login", response_model=TokenResp)
async def login_student(body: LoginStudentReq):
    # Passwordless login — student authenticated by Student ID only
    s = await db.students.find_one({"student_id": body.student_id})
    if not s:
        raise HTTPException(401, "Student ID not found")
    role = "cr" if s.get("is_cr") else "student"
    tok = create_token(body.student_id, role, s["id"])
    return TokenResp(access_token=tok, role=role, user={
        "id": s["id"], "student_id": s["student_id"], "name": s["name"],
        "course": s.get("course"), "semester": s.get("semester"),
        "email": s.get("email"), "phone": s.get("phone"),
        "photo_base64": s.get("photo_base64"),
        "is_cr": bool(s.get("is_cr")), "cr_role": s.get("cr_role"),
    })


@api.post("/auth/admin/login", response_model=TokenResp)
async def login_admin(body: LoginAdminReq):
    a = await db.admins.find_one({"username": body.username})
    if not a or not verify_password(body.password, a.get("password_hash", "")):
        raise HTTPException(401, "Invalid username or password")
    tok = create_token(body.username, "admin", a["id"])
    return TokenResp(access_token=tok, role="admin", user={
        "id": a["id"], "username": a["username"], "name": a.get("name", "Administrator"),
    })


@api.get("/auth/me")
async def me(u=Depends(get_current_user)):
    if u["role"] == "student":
        s = await db.students.find_one({"id": u["uid"]}, {"_id": 0, "password_hash": 0})
        return {"role": "student", "user": s}
    a = await db.admins.find_one({"id": u["uid"]}, {"_id": 0, "password_hash": 0})
    return {"role": "admin", "user": a}


# ==================== Push registration ====================
@api.post("/register-push", status_code=201)
async def register_push(body: RegisterPushBody):
    try:
        resp = await _push_client.post("/api/v1/push/users/register", json=body.model_dump())
        if resp.status_code >= 500:
            raise HTTPException(502, "Push provider unavailable")
    except HTTPException:
        raise
    except Exception as e:
        logger.warning(f"register-push relay failed: {e}")
    return {"status": "registered"}


# ==================== Students CRUD ====================
@api.get("/students")
async def list_students(q: Optional[str] = None, u=Depends(get_current_user)):
    query = {}
    if q:
        query = {"$or": [
            {"name": {"$regex": q, "$options": "i"}},
            {"student_id": {"$regex": q, "$options": "i"}},
        ]}
    docs = await db.students.find(query, {"_id": 0, "password_hash": 0}).to_list(500)
    return docs


@api.post("/students")
async def create_student(body: StudentCreate, u=Depends(require_admin)):
    exists = await db.students.find_one({"student_id": body.student_id})
    if exists:
        raise HTTPException(400, "Student ID already exists")
    doc = {
        "id": str(uuid.uuid4()),
        "student_id": body.student_id,
        "name": body.name,
        "email": body.email,
        "course": body.course,
        "semester": body.semester,
        "phone": body.phone,
        "photo_base64": None,
        "password_hash": hash_password(body.password),
        "is_cr": bool(body.is_cr),
        "cr_role": body.cr_role,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.students.insert_one(doc)
    doc.pop("_id", None)
    doc.pop("password_hash", None)
    return doc


@api.put("/students/{student_id}/cr")
async def toggle_cr(student_id: str, body: dict, u=Depends(require_admin)):
    is_cr = bool(body.get("is_cr", False))
    cr_role = body.get("cr_role") or ("CR" if is_cr else None)
    res = await db.students.update_one(
        {"student_id": student_id},
        {"$set": {"is_cr": is_cr, "cr_role": cr_role}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Student not found")
    doc = await db.students.find_one({"student_id": student_id}, {"_id": 0, "password_hash": 0})
    return doc


@api.put("/students/{student_id}")
async def update_student(student_id: str, body: StudentUpdate, u=Depends(get_current_user)):
    # Students can update own profile, admin can update any
    if u["role"] == "student" and u["sub"] != student_id:
        raise HTTPException(403, "Cannot edit others")
    update = {k: v for k, v in body.model_dump().items() if v is not None}
    if not update:
        raise HTTPException(400, "No fields")
    res = await db.students.update_one({"student_id": student_id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "Student not found")
    doc = await db.students.find_one({"student_id": student_id}, {"_id": 0, "password_hash": 0})
    return doc


@api.delete("/students/{student_id}")
async def delete_student(student_id: str, u=Depends(require_admin)):
    res = await db.students.delete_one({"student_id": student_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"deleted": True}


# ==================== Teachers CRUD ====================
@api.get("/teachers")
async def list_teachers(u=Depends(get_current_user)):
    return await db.teachers.find({}, {"_id": 0}).to_list(500)


@api.post("/teachers")
async def create_teacher(body: TeacherCreate, u=Depends(require_admin)):
    doc = {"id": str(uuid.uuid4()), **body.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.teachers.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.delete("/teachers/{tid}")
async def delete_teacher(tid: str, u=Depends(require_admin)):
    await db.teachers.delete_one({"id": tid})
    return {"deleted": True}


# ==================== Notices ====================
@api.get("/notices")
async def list_notices(u=Depends(get_current_user)):
    return await db.notices.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)


@api.post("/notices")
async def create_notice(body: NoticeCreate, u=Depends(require_admin_or_cr)):
    doc = {
        "id": str(uuid.uuid4()),
        **body.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "author": u["sub"],
    }
    await db.notices.insert_one(doc)
    doc.pop("_id", None)
    await notify_all_students(f"New Notice: {body.title}", body.body[:120], action_url=f"/(student)/notices")
    return doc


@api.put("/notices/{nid}")
async def update_notice(nid: str, body: NoticeCreate, u=Depends(require_admin)):
    await db.notices.update_one({"id": nid}, {"$set": body.model_dump()})
    doc = await db.notices.find_one({"id": nid}, {"_id": 0})
    return doc


@api.delete("/notices/{nid}")
async def delete_notice(nid: str, u=Depends(require_admin)):
    await db.notices.delete_one({"id": nid})
    return {"deleted": True}


# ==================== Notes (PDF) ====================
@api.get("/notes")
async def list_notes(u=Depends(get_current_user)):
    # exclude the huge pdf_base64 from listing
    return await db.notes.find({}, {"_id": 0, "pdf_base64": 0}).sort("created_at", -1).to_list(500)


@api.get("/notes/{nid}")
async def get_note(nid: str, u=Depends(get_current_user)):
    doc = await db.notes.find_one({"id": nid}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Not found")
    return doc


@api.post("/notes")
async def create_note(body: NoteCreate, u=Depends(require_admin)):
    doc = {
        "id": str(uuid.uuid4()),
        **body.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.notes.insert_one(doc)
    await notify_all_students(f"New Note: {body.title}", f"{body.subject} — tap to view", action_url=f"/(student)/notes")
    return {"id": doc["id"], "title": doc["title"], "subject": doc["subject"]}


@api.delete("/notes/{nid}")
async def delete_note(nid: str, u=Depends(require_admin)):
    await db.notes.delete_one({"id": nid})
    return {"deleted": True}


# ==================== Events ====================
@api.get("/events")
async def list_events(u=Depends(get_current_user)):
    return await db.events.find({}, {"_id": 0}).sort("date", 1).to_list(500)


@api.post("/events")
async def create_event(body: EventCreate, u=Depends(require_admin_or_cr)):
    doc = {
        "id": str(uuid.uuid4()),
        **body.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.events.insert_one(doc)
    doc.pop("_id", None)
    await notify_all_students(f"New Event: {body.title}", body.description or body.date, action_url=f"/(student)/events")
    return doc


@api.put("/events/{eid}")
async def update_event(eid: str, body: EventCreate, u=Depends(require_admin)):
    await db.events.update_one({"id": eid}, {"$set": body.model_dump()})
    return await db.events.find_one({"id": eid}, {"_id": 0})


@api.delete("/events/{eid}")
async def delete_event(eid: str, u=Depends(require_admin)):
    await db.events.delete_one({"id": eid})
    return {"deleted": True}


# ==================== Timetable ====================
@api.get("/timetable")
async def list_timetable(u=Depends(get_current_user)):
    return await db.timetable.find({}, {"_id": 0}).to_list(500)


@api.post("/timetable")
async def add_timetable(body: TimetableSlot, u=Depends(require_admin)):
    doc = {"id": str(uuid.uuid4()), **body.model_dump()}
    await db.timetable.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.delete("/timetable/{tid}")
async def del_timetable(tid: str, u=Depends(require_admin)):
    await db.timetable.delete_one({"id": tid})
    return {"deleted": True}


# ==================== Assignments ====================
@api.get("/assignments")
async def list_assignments(u=Depends(get_current_user)):
    return await db.assignments.find({}, {"_id": 0}).sort("due_date", 1).to_list(500)


@api.post("/assignments")
async def create_assignment(body: AssignmentCreate, u=Depends(require_admin)):
    doc = {"id": str(uuid.uuid4()), **body.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.assignments.insert_one(doc)
    doc.pop("_id", None)
    await notify_all_students(f"New Assignment: {body.title}", f"Due {body.due_date}", action_url=f"/(student)/assignments")
    return doc


@api.delete("/assignments/{aid}")
async def del_assignment(aid: str, u=Depends(require_admin)):
    await db.assignments.delete_one({"id": aid})
    return {"deleted": True}


# ==================== Exams ====================
@api.get("/exams")
async def list_exams(u=Depends(get_current_user)):
    return await db.exams.find({}, {"_id": 0}).sort("date", 1).to_list(500)


@api.post("/exams")
async def create_exam(body: ExamCreate, u=Depends(require_admin)):
    doc = {"id": str(uuid.uuid4()), **body.model_dump()}
    await db.exams.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.delete("/exams/{eid}")
async def del_exam(eid: str, u=Depends(require_admin)):
    await db.exams.delete_one({"id": eid})
    return {"deleted": True}


# ==================== Attendance ====================
@api.post("/attendance")
async def mark_attendance(body: AttendanceMark, u=Depends(require_admin_or_cr)):
    doc = {"id": str(uuid.uuid4()), **body.model_dump(),
           "marked_by": u["sub"], "marked_at": datetime.now(timezone.utc).isoformat()}
    await db.attendance.insert_one(doc)
    doc.pop("_id", None)
    return doc


class BulkAttendance(BaseModel):
    subject: str
    date: str
    entries: List[dict]  # [{student_id, present}]


@api.post("/attendance/bulk")
async def mark_attendance_bulk(body: BulkAttendance, u=Depends(require_admin_or_cr)):
    if not body.entries:
        return {"created": 0}
    now = datetime.now(timezone.utc).isoformat()
    docs = []
    for e in body.entries:
        sid = e.get("student_id")
        if not sid:
            continue
        docs.append({
            "id": str(uuid.uuid4()),
            "student_id": sid,
            "subject": body.subject,
            "date": body.date,
            "present": bool(e.get("present")),
            "marked_by": u["sub"],
            "marked_at": now,
        })
    if docs:
        await db.attendance.insert_many(docs)
    return {"created": len(docs)}


@api.get("/attendance")
async def list_attendance(student_id: Optional[str] = None, u=Depends(get_current_user)):
    query = {}
    if u["role"] == "student":
        query["student_id"] = u["sub"]
    elif student_id:
        query["student_id"] = student_id
    return await db.attendance.find(query, {"_id": 0}).to_list(1000)


@api.get("/attendance/summary")
async def attendance_summary(student_id: Optional[str] = None, u=Depends(get_current_user)):
    sid = u["sub"] if u["role"] == "student" else student_id
    if not sid:
        raise HTTPException(400, "student_id required")
    records = await db.attendance.find({"student_id": sid}, {"_id": 0}).to_list(1000)
    by_subject: dict = {}
    for r in records:
        s = r["subject"]
        if s not in by_subject:
            by_subject[s] = {"present": 0, "total": 0}
        by_subject[s]["total"] += 1
        if r.get("present"):
            by_subject[s]["present"] += 1
    total = sum(v["total"] for v in by_subject.values())
    present = sum(v["present"] for v in by_subject.values())
    pct = round((present / total) * 100, 1) if total else 0
    return {"overall_percent": pct, "total_classes": total, "present": present, "by_subject": by_subject}


# ==================== Results ====================
@api.post("/results")
async def create_result(body: ResultCreate, u=Depends(require_admin)):
    doc = {"id": str(uuid.uuid4()), **body.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.results.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.get("/results")
async def list_results(u=Depends(get_current_user)):
    query = {}
    if u["role"] == "student":
        query["student_id"] = u["sub"]
    return await db.results.find(query, {"_id": 0}).to_list(500)


@api.delete("/results/{rid}")
async def del_result(rid: str, u=Depends(require_admin)):
    await db.results.delete_one({"id": rid})
    return {"deleted": True}


# ==================== Admin dashboard stats ====================
@api.get("/admin/stats")
async def admin_stats(u=Depends(require_admin)):
    return {
        "students": await db.students.count_documents({}),
        "teachers": await db.teachers.count_documents({}),
        "notices": await db.notices.count_documents({}),
        "events": await db.events.count_documents({}),
        "notes": await db.notes.count_documents({}),
        "assignments": await db.assignments.count_documents({}),
    }


# ==================== Root & startup ====================
@api.get("/")
async def root():
    return {"app": "ClassHub", "status": "ok"}


@app.on_event("startup")
async def on_startup():
    # Idempotent admin seed
    existing = await db.admins.find_one({"username": "admin"})
    if not existing:
        await db.admins.insert_one({
            "id": str(uuid.uuid4()),
            "username": "admin",
            "name": "Administrator",
            "password_hash": hash_password("admin123"),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded default admin user: admin / admin123")


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
    await _push_client.aclose()


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
