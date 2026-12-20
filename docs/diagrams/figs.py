import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from diag import SVG, render, EXT, HI, FILL

OUT = sys.argv[1]
which = sys.argv[2:] or ["f22", "f23", "f32", "f33", "f34", "f35"]


def f22():
    s = SVG(1200, 860)
    # presentation tier
    s.package(20, 20, 1160, 190, "Presentation Tier (Browser): React single-page application")
    portals = ["Admin Portal", "Record Officer Portal", "Auditor Portal", "Member Portal", "Public Pages"]
    subs = [None, None, None, None, "(sign-in, self-registration)"]
    for i, (p, sub) in enumerate(zip(portals, subs)):
        s.box(45 + i * 226, 70, 205, 62, p, sub=sub, fill=HI)
    s.text(600, 180, "React Router 6 (role-guarded routes)  •  Fetch API (JSON)  •  built with Vite into static files",
           size=14, italic=True, fill="#444")
    # application tier
    s.package(20, 260, 1160, 330, "Application Tier: Node.js / Express REST API (/api/v1)")
    mods = [["Auth & RBAC", "Members & Contracts", "Self-Registration", "Groups & Rules", "Rounds"],
            ["Contributions & Receipts", "Chapa Payments", "Lottery & Votes", "Payouts & Guarantors", "Penalty & Blacklist"],
            ["Reports & Audit", "Scheduler (node-cron)", "Reminders", "Notifier & Mailer", "Settings"]]
    for r, row in enumerate(mods):
        for c, m in enumerate(row):
            s.box(45 + c * 226, 305 + r * 92, 205, 66, m, icon=True)
    # data tier
    s.package(20, 650, 480, 190, "Data Tier")
    s.database(50, 700, 200, 110, "MySQL Database", "(InnoDB, ACID)")
    s.box(280, 715, 195, 80, ["Protected File Store"], sub="(photos, signatures)")
    # external services
    s.package(560, 650, 620, 190, "External Services", fill="#FFFDF7")
    s.box(590, 705, 260, 92, "Chapa Payment Gateway", sub="(Telebirr, CBE Birr, bank, card)", fill=EXT)
    s.box(890, 705, 260, 92, "SMTP Mail Server", sub="(Gmail)", fill=EXT)
    # arrows
    s.poly([(600, 210), (600, 260)], start="arrow")
    s.label(600, 241, "REST over HTTPS (JWT bearer token)")
    s.poly([(260, 590), (260, 650)])
    s.label(260, 627, "parameterized SQL")
    s.poly([(498, 590), (498, 622), (680, 622), (680, 705)])
    s.label(560, 628, "payment init / transfer API")
    s.poly([(800, 705), (800, 590)], dash="6,4")
    s.label(808, 660, "webhook (payment confirmed)", anchor="start")
    s.poly([(950, 590), (950, 640), (1020, 640), (1020, 705)])
    s.label(985, 626, "SMTP (emails)")
    return s, "f22_architecture"


def f23():
    s = SVG(1180, 1180)
    s.rect(300, 20, 580, 1140, fill="#FCFCFC", rx=0, sw=1.6)
    s.text(590, 48, "Ekub Management System", size=18, weight="bold")
    ucs = [("UC-03", "Manage Equb Group and Rules"), ("UC-10", "Manage Blacklist"),
           ("UC-08", "Approve and Disburse Payout via Chapa"), ("UC-14", "View Audit Log"),
           ("UC-13", "Generate Report"), ("UC-09", "Approve Payout for Cash Disbursement"),
           ("UC-12", "Hold a Group Vote"), ("UC-02", "Register Member"), ("UC-04", "Record Contribution"),
           ("UC-11", "Self-Register Through a Link"), ("UC-07", "Manage Guarantor"),
           ("UC-05", "Initiate Chapa Payment"), ("UC-01", "Authenticate"), ("UC-06", "Run Lottery Draw"),
           ("UC-15", "Run Scheduled Jobs (penalties, reminders, vote expiry)")]
    pos = {}
    for i, (uid, name) in enumerate(ucs):
        cy = 100 + i * 72
        pos[uid] = cy
        words = name.split(" ")
        rows = [uid + ": " + name] if len(name) < 34 else [uid + ": " + " ".join(words[:4]), " ".join(words[4:])]
        s.usecase(590, cy, 255, 30, rows, size=14)
    actors = {"Admin": (130, 300), "Record Officer": (130, 690), "Auditor": (130, 1000),
              "Member": (1050, 820), "Scheduler": (1050, 1080)}
    for a, (x, y) in actors.items():
        s.actor(x, y, [a] if a != "Scheduler" else ["Scheduler", "(system actor)"])
    links = {"Admin": ["UC-03", "UC-10", "UC-08", "UC-14", "UC-13", "UC-09", "UC-12", "UC-01", "UC-06"],
             "Record Officer": ["UC-13", "UC-09", "UC-02", "UC-04", "UC-11", "UC-07", "UC-01"],
             "Auditor": ["UC-14", "UC-13", "UC-01"],
             "Member": ["UC-12", "UC-11", "UC-07", "UC-05", "UC-01"],
             "Scheduler": ["UC-06", "UC-15"]}
    for a, lst in links.items():
        x, y = actors[a]
        for u in lst:
            cy = pos[u]
            if x < 590:
                s.poly([(x + 22, y - 9), (336, cy)], end=None, sw=1.1)
            else:
                s.poly([(x - 22, y - 9), (844, cy)], end=None, sw=1.1)
    return s, "f23_use_cases"



def f32():
    s = SVG(1040, 960)
    s.package(15, 15, 1010, 125, "Presentation Subsystem: React single-page application")
    portals = [("Admin Portal", None), ("Record Officer", "Portal"), ("Auditor Portal", None), ("Member Portal", None), ("Public Pages", "(sign-in, join link)")]
    for i, (p, sub) in enumerate(portals):
        if sub == "Portal":
            s.box(30 + i * 199, 60, 184, 60, ["Record Officer", "Portal"], fill=HI)
        else:
            s.box(30 + i * 199, 60, 184, 60, p, sub=sub, fill=HI)
    s.poly([(520, 140), (520, 185)], start="arrow")
    s.label(520, 168, "REST over HTTPS (JSON, JWT)")
    s.package(15, 185, 1010, 480, "Application Subsystem: Node.js / Express REST API")
    s.package(30, 232, 200, 125, "Identity & Access", size=15)
    s.box(45, 280, 170, 60, "Auth & RBAC", sub="(JWT, roles)")
    s.package(245, 232, 240, 125, "Reporting & Visibility", size=15)
    s.box(258, 280, 105, 60, "Reports")
    s.box(370, 280, 102, 60, "Audit")
    s.package(500, 232, 225, 125, "Enforcement", size=15)
    s.box(512, 280, 100, 60, "Penalty")
    s.box(618, 280, 100, 60, "Blacklist")
    s.package(755, 232, 255, 125, "Orchestration", size=15)
    s.box(768, 280, 120, 60, ["Scheduler", "(node-cron)"])
    s.box(896, 280, 104, 60, "Reminders")
    s.poly([(755, 310), (725, 310)], dash="6,4")
    s.package(30, 395, 980, 195, "Core Domain", size=15)
    core = ["Members", "Contracts", "Groups & Rules", "Rounds", "Contributions",
            "Chapa Payments", "Lottery", "Payouts", "Registration", "Votes"]
    for i, m in enumerate(core):
        s.box(45 + (i % 5) * 193, 440 + (i // 5) * 72, 178, 58, m)
    s.poly([(882, 357), (882, 395)], dash="6,4")
    s.label(950, 381, "scheduled jobs", size=12)
    s.rect(30, 603, 980, 46, fill="#FFFFFF", rx=4, dash="5,4")
    s.text(520, 632, "Shared core: MySQL pool and transactions  \u00b7  notifier and mailer  \u00b7  request validation (zod)  \u00b7  error handling  \u00b7  logging",
           size=14, italic=True, fill="#333")
    # data
    s.package(15, 700, 400, 245, "Data Subsystem")
    s.database(40, 752, 170, 170, "MySQL Database", "(26 tables, InnoDB)")
    s.box(230, 770, 168, 90, ["Protected", "File Store"], sub="(photos, signatures)")
    # infrastructure
    s.package(440, 700, 585, 245, "Infrastructure")
    s.box(460, 750, 170, 75, "Chapa Gateway", sub="(external)", fill=EXT)
    s.box(650, 750, 170, 75, "SMTP Mail Server", sub="(external, Gmail)", fill=EXT)
    s.box(460, 852, 170, 72, "Backup Worker", sub="(mysqldump + gpg)")
    s.box(650, 852, 170, 72, ["Nginx Reverse", "Proxy"], sub="(TLS, static files)")
    s.box(840, 852, 170, 72, "PM2 / systemd", sub="(process manager)")
    s.box(840, 750, 170, 75, "Offsite Backup", sub="Store (external)", fill=EXT)
    # links
    s.poly([(125, 665), (125, 752)])
    s.label(135, 690, "SQL", size=12, anchor="start")
    s.poly([(600, 665), (600, 750)], start="arrow")
    s.label(608, 690, "API calls / webhook", size=12, anchor="start")
    s.poly([(735, 665), (735, 750)])
    s.label(743, 690, "SMTP", size=12, anchor="start")
    s.poly([(460, 888), (210, 888)])
    s.label(335, 882, "nightly dump", size=12)
    s.poly([(600, 852), (600, 838), (925, 838), (925, 825)])
    return s, "f32_subsystems"


def f33():
    s = SVG(1010, 785)
    s.package(15, 15, 265, 255, "Web Browser")
    s.box(30, 60, 235, 100, "React SPA", sub=["Admin, Record Officer,", "Auditor & Member portals"], icon=True, fill=HI)
    s.box(30, 185, 235, 65, "Signature Pad", sub="(canvas signature capture)", icon=True, fill=HI)
    s.poly([(147, 185), (147, 160)])
    s.box(330, 60, 165, 100, ["Nginx Reverse", "Proxy"], sub=["TLS :443, serves", "client/dist"])
    s.poly([(265, 100), (330, 100)])
    s.label(297, 92, "HTTPS", size=12)
    s.package(570, 15, 425, 455, "API Server (Node.js / Express, PM2)", size=15)
    s.box(590, 62, 390, 52, "Express Router (/api/v1)", icon=True)
    s.poly([(495, 100), (590, 100)])
    s.label(542, 92, "HTTP :3000", size=12)
    s.box(590, 150, 185, 62, "Auth Middleware", sub="(JWT, RBAC, zod)", icon=True)
    s.box(795, 150, 185, 62, "Webhook Verifier", sub="(HMAC-SHA256)", icon=True)
    s.box(590, 250, 235, 62, "Domain Modules (17)", sub="(routes + services)", icon=True)
    s.box(855, 250, 125, 62, ["node-cron", "Scheduler"])
    s.box(590, 362, 120, 72, ["Chapa", "Service"])
    s.box(725, 362, 120, 72, ["Notifier &", "Mailer"], sub="(nodemailer)")
    s.box(860, 362, 120, 72, "MySQL Driver", sub="(mysql2 pool)")
    s.poly([(682, 114), (682, 150)])
    s.poly([(887, 114), (887, 150)])
    s.poly([(682, 212), (682, 250)])
    s.poly([(810, 212), (810, 250)])
    s.poly([(855, 281), (825, 281)])
    s.poly([(707, 312), (707, 337), (650, 337), (650, 362)])
    s.poly([(707, 337), (785, 337), (785, 362)])
    s.poly([(707, 337), (920, 337), (920, 362)])
    # Chapa
    s.package(15, 520, 545, 240, "Chapa Gateway (external)", size=15, fill="#FFFDF7")
    s.box(35, 575, 245, 60, "Hosted Checkout Page", sub="(Telebirr, CBE Birr, card)", fill=EXT)
    s.box(300, 575, 240, 60, "Webhook Delivery", fill=EXT)
    s.box(35, 670, 160, 62, ["Payment", "Init API"], fill=EXT)
    s.box(208, 670, 160, 62, ["Verify", "Transaction API"], fill=EXT)
    s.box(381, 670, 159, 62, ["Transfer", "API"], fill=EXT)
    s.poly([(255, 270), (255, 575)], start="arrow")
    s.label(255, 420, "redirect / return", size=12)
    s.poly([(420, 575), (420, 160)], dash="6,4")
    s.label(420, 380, "webhook (signed)", size=12)
    s.poly([(650, 434), (650, 610), (560, 610)])
    s.label(650, 520, "HTTPS API", size=12)
    s.box(705, 565, 160, 70, "SMTP Mail Server", sub="(smtp.gmail.com)", fill=EXT)
    s.poly([(785, 434), (785, 565)])
    s.label(785, 505, "SMTP (TLS)", size=12)
    s.database(880, 540, 115, 135, "MySQL", "Database")
    s.poly([(920, 434), (920, 540)])
    s.label(950, 495, "SQL", size=12)
    s.box(880, 705, 115, 60, "Backup", sub="Worker")
    s.poly([(937, 705), (937, 677)])
    return s, "f33_components"


def f34():
    s = SVG(1010, 770)
    s.node(20, 20, 220, 72, ["DNS + Let's Encrypt", "public hostname, TLS certificate"], size=14)
    s.node(330, 12, 330, 118, "Client Devices", size=15)
    s.box(348, 58, 294, 58, "Web Browser (Chrome, Firefox, Edge)", sub="runs the React SPA", size=14, fill=HI)
    s.node(20, 170, 740, 580, ["Production Host", "Ubuntu Server 22.04 LTS, 2 vCPU, 4 GB RAM"], size=15)
    s.box(330, 245, 260, 72, "Nginx Reverse Proxy", sub="(TLS :443, serves client/dist)", icon=True)
    s.box(330, 375, 260, 90, "Node.js / Express API", sub=["(PM2, HTTP :3000 on loopback,", "includes node-cron scheduler)"], icon=True)
    s.database(60, 505, 170, 130, "MySQL 8", "(XAMPP MariaDB in dev)")
    s.box(330, 525, 200, 90, "Protected File Store", sub=["(photos, ID scans,", "signatures)"])
    s.box(580, 525, 160, 80, "Backup Worker", sub="(nightly cron)", icon=True)
    s.node(800, 235, 195, 90, ["Chapa Payment Gateway", "api.chapa.co"], size=14)
    s.node(800, 380, 195, 80, ["SMTP Mail Server", "smtp.gmail.com :465"], size=14)
    s.node(800, 515, 195, 100, ["Offsite Backup Store", "SFTP / S3-compatible,", "gpg-encrypted dumps"], size=14)
    s.poly([(495, 130), (495, 245)])
    s.label(495, 160, "HTTPS :443")
    s.poly([(130, 92), (130, 184)])
    s.label(130, 145, "A record")
    s.poly([(460, 317), (460, 375)])
    s.label(460, 352, "HTTP :3000 (loopback)", size=12)
    s.poly([(330, 430), (145, 430), (145, 505)])
    s.label(238, 423, "TCP :3306 (loopback)", size=12)
    s.poly([(430, 465), (430, 525)])
    s.label(430, 500, "read / write", size=12)
    s.poly([(660, 605), (660, 700), (145, 700), (145, 637)])
    s.label(400, 694, "mysqldump", size=12)
    s.poly([(590, 400), (700, 400), (700, 290), (800, 290)])
    s.label(645, 393, "HTTPS", size=12)
    s.poly([(800, 262), (590, 262)], dash="6,4")
    s.label(700, 256, "webhook (HTTPS)", size=12)
    s.poly([(590, 440), (800, 440)])
    s.label(700, 433, "SMTP (TLS)", size=12)
    s.poly([(740, 565), (800, 565)])
    return s, "f34_deployment"


# ---------------- ER diagram ----------------
HDR, PADT, RH = 24, 6, 18
TW = 200


class Tbl:
    def __init__(self, name, x, y, rows):
        self.name, self.x, self.y, self.rows = name, x, y, rows
        self.w = TW
        self.h = HDR + PADT + len(rows) * RH + 4

    def ry(self, col):
        for i, r in enumerate(self.rows):
            if r[1] == col:
                return self.y + HDR + PADT + i * RH + RH / 2
        raise KeyError(self.name + "." + col)

    @property
    def L(self): return self.x

    @property
    def R(self): return self.x + self.w

    @property
    def T(self): return self.y

    @property
    def B(self): return self.y + self.h


def draw_table(s, t):
    s.rect(t.x, t.y, t.w, t.h, fill="#FFFFFF", rx=3, sw=1.3)
    s.el.append(f'<rect x="{t.x}" y="{t.y}" width="{t.w}" height="{HDR}" rx="3" fill="#E3EAF3" stroke="#333" stroke-width="1.3"/>')
    s.text(t.x + t.w / 2, t.y + 17, t.name, size=14.5, weight="bold")
    for i, (tag, col, tgt) in enumerate(t.rows):
        yy = t.y + HDR + PADT + i * RH + 13
        if tag:
            s.text(t.x + 5, yy, tag, size=10.5, anchor="start", weight="bold" if "PK" in tag else "normal",
                   italic=(tag == "FK"), fill="#1F3F6E" if "PK" in tag else "#444")
        s.text(t.x + 46, yy, col, size=13.5, anchor="start", weight="bold" if "PK" in (tag or "") else "normal")
        if tgt:
            s.text(t.x + t.w - 5, yy, tgt, size=11.5, anchor="end", italic=True, fill="#666")


def f35():
    s = SVG(1012, 1215)
    xA, xB, xC, xD = 8, 260, 512, 764
    PK, FK = "PK", "FK"
    U = "\u2192 users"
    T = {}

    def add(name, x, y, rows):
        T[name] = Tbl(name, x, y, rows)
        return T[name]

    # column A
    add("users", xA, 60, [(PK, "user_id", None), (None, "username (email)", None), (None, "role", None), (None, "status", None)])
    add("password_resets", xA, 196, [(PK, "reset_id", None), (FK, "user_id", None), (None, "token_hash", None), (None, "expires_at", None)])
    add("portal_notifications", xA, 332, [(PK, "notification_id", None), (FK, "user_id", None), (None, "title", None), (None, "read_at", None)])
    add("token_denylist", xA, 468, [(PK, "jti", None), (None, "expires_at", None)])
    add("system_config", xA, 568, [(PK, "config_key", None), (None, "config_value", None), (FK, "updated_by", U)])
    add("audit_log", xA, 686, [(PK, "log_id", None), (FK, "actor_user_id", U), (None, "action", None), (None, "target_entity", None), (None, "occurred_at", None)])
    add("scheduler_runs", xA, 840, [(PK, "run_id", None), (None, "job_name", None), (None, "status", None)])
    # column B
    add("group_members", xB, 60, [(PK, "gm_id", None), (FK, "group_id", None), (FK, "member_id", None), (None, "has_won", None)])
    add("registration_invites", xB, 202, [(PK, "invite_id", None), (FK, "group_id", None), (None, "token_hash", None), (None, "expires_at", None), (FK, "created_by", U)])
    add("member_applications", xB, 362, [(PK, "application_id", None), (FK, "invite_id", None), (FK, "group_id", None), (FK, "member_id", None), (None, "status", None), (FK, "reviewed_by", U)])
    add("blacklist", xB, 540, [(PK, "blacklist_id", None), (FK, "member_id", None), (None, "reason", None), (FK, "listed_by", U), (FK, "cleared_by", U)])
    add("contracts", xB, 700, [(PK, "contract_id", None), (FK, "member_id", None), (FK, "guarantor_member_id", None), (None, "contract_text_hash", None), (None, "status", None)])
    add("members", xB, 860, [(PK, "member_id", None), (None, "full_name", None), (None, "national_id", None), (None, "phone", None), (None, "state", None), (FK, "user_id", None)])
    # column C
    add("group_rules", xC, 60, [("PK,FK", "group_id", None), (PK, "config_key", None), (None, "config_value", None), (FK, "updated_by", U)])
    add("equb_groups", xC, 202, [(PK, "group_id", None), (None, "name", None), (None, "contribution_amount", None), (None, "cycle_interval", None), (None, "status", None), (FK, "created_by", U)])
    add("rounds", xC, 380, [(PK, "round_id", None), (FK, "group_id", None), (None, "round_number", None), (FK, "winner_member_id", None), (None, "pool_total", None), (None, "status", None)])
    add("winner_votes", xC, 558, [(PK, "vote_id", None), (FK, "group_id", None), (FK, "round_id", None), (FK, "nominee_member_id", None), (None, "threshold_percent", None), (None, "status", None), (FK, "created_by", U)])
    add("winner_vote_ballots", xC, 754, [("PK,FK", "vote_id", None), ("PK,FK", "member_id", None), (None, "choice", None)])
    # column D
    add("contributions", xD, 60, [(PK, "contribution_id", None), (FK, "round_id", None), (FK, "member_id", None), (None, "amount", None), (None, "chapa_tx_ref", None), (None, "status", None), (FK, "recorded_by", U)])
    add("pending_payments", xD, 256, [(PK, "pp_id", None), (FK, "contribution_id", None), (None, "idempotency_key", None), (None, "status", None)])
    add("receipts", xD, 398, [(PK, "receipt_id", None), (FK, "contribution_id", None), (FK, "payout_id", None), (None, "receipt_number", None), (FK, "replaced_by_receipt_id", None)])
    add("payouts", xD, 558, [(PK, "payout_id", None), (FK, "round_id", None), (FK, "member_id", None), (None, "amount", None), (None, "disbursement_method", None), (None, "status", None), (FK, "approved_by", U), (FK, "disbursed_by", U)])
    add("lottery_results", xD, 772, [(PK, "lottery_id", None), (FK, "round_id", None), (FK, "winner_member_id", None), (None, "result_hash", None), ("ref", "vote_id", "\u2192 winner_votes"), (FK, "witness_user_id", U)])
    # bottom strip
    add("chapa_log", xA, 1075, [(PK, "log_id", None), (None, "operation", None), (None, "reference", None), (None, "outcome", None)])
    add("notifications_outbox", xB, 1075, [(PK, "outbox_id", None), (None, "channel", None), (None, "recipient", None), (None, "status", None)])
    add("email_reminders", xC, 1075, [("PK,ref", "member_id", "\u2192 members"), ("PK,ref", "round_id", "\u2192 rounds"), (PK, "kind", None), (None, "sent_at", None)])

    def rel(pts):  # first point = child (many), last point = parent (one)
        s.poly(pts, start="many", end="one", sw=1.2)

    t = T
    # direct vertical links between stacked tables
    rel([(100, t["password_resets"].T), (100, t["users"].B)])
    rel([(330, t["contracts"].B), (330, t["members"].T)])
    rel([(400, t["contracts"].B), (400, t["members"].T)])
    s.text(340, 852, "member", size=10.5, anchor="start", italic=True, fill="#555")
    s.text(410, 852, "guarantor", size=10.5, anchor="start", italic=True, fill="#555")
    rel([(360, t["member_applications"].T), (360, t["registration_invites"].B)])
    rel([(612, t["group_rules"].B), (612, t["equb_groups"].T)])
    rel([(612, t["rounds"].T), (612, t["equb_groups"].B)])
    rel([(612, t["winner_votes"].T), (612, t["rounds"].B)])
    rel([(612, t["winner_vote_ballots"].T), (612, t["winner_votes"].B)])
    rel([(864, t["pending_payments"].T), (864, t["contributions"].B)])
    rel([(864, t["payouts"].T), (864, t["receipts"].B)])
    # channel A|B (208..260)
    rel([(208, t["portal_notifications"].ry("user_id")), (216, t["portal_notifications"].ry("user_id")), (216, 117), (208, 117)])
    rel([(260, t["members"].ry("user_id")), (223, t["members"].ry("user_id")), (223, 99), (208, 99)])
    rel([(260, t["blacklist"].ry("member_id")), (251, t["blacklist"].ry("member_id")), (251, 884), (260, 884)])
    rel([(260, t["member_applications"].ry("member_id")), (244, t["member_applications"].ry("member_id")), (244, 904), (260, 904)])
    rel([(260, t["group_members"].ry("member_id")), (237, t["group_members"].ry("member_id")), (237, 924), (260, 924)])
    # channel B|C (460..512)
    rel([(512, t["rounds"].ry("winner_member_id")), (467, t["rounds"].ry("winner_member_id")), (467, 900), (460, 900)])
    rel([(512, t["winner_votes"].ry("nominee_member_id")), (474, t["winner_votes"].ry("nominee_member_id")), (474, 925), (460, 925)])
    rel([(512, t["winner_vote_ballots"].ry("member_id")), (481, t["winner_vote_ballots"].ry("member_id")), (481, 950), (460, 950)])
    rel([(460, t["group_members"].ry("group_id")), (488, t["group_members"].ry("group_id")), (488, 215), (512, 215)])
    y_inv = t["registration_invites"].ry("group_id")
    rel([(460, y_inv), (512, y_inv)])
    rel([(460, t["member_applications"].ry("group_id")), (495, t["member_applications"].ry("group_id")), (495, 318), (512, 318)])
    rel([(512, t["winner_votes"].ry("group_id")), (504, t["winner_votes"].ry("group_id")), (504, 336), (512, 336)])
    # channel C|D (712..764): rounds -> money tables
    rel([(764, t["contributions"].ry("round_id")), (754, t["contributions"].ry("round_id")), (754, 400), (712, 400)])
    rel([(764, t["payouts"].ry("round_id")), (742, t["payouts"].ry("round_id")), (742, 425), (712, 425)])
    rel([(764, t["lottery_results"].ry("round_id")), (730, t["lottery_results"].ry("round_id")), (730, 450), (712, 450)])
    # right margin (964..): contributions -> receipts, receipts self reference
    rel([(964, t["receipts"].ry("contribution_id")), (976, t["receipts"].ry("contribution_id")), (976, 207), (964, 207)])
    yr = t["receipts"].ry("replaced_by_receipt_id")
    rel([(964, yr), (982, yr), (982, yr - 26), (964, yr - 26)])
    # members -> money tables via the bottom corridor
    mb = t["members"].B
    rel([(964, t["contributions"].ry("member_id")), (1004, t["contributions"].ry("member_id")), (1004, 1040), (290, 1040), (290, mb)])
    rel([(964, t["payouts"].ry("member_id")), (996, t["payouts"].ry("member_id")), (996, 1031), (320, 1031), (320, mb)])
    rel([(964, t["lottery_results"].ry("winner_member_id")), (988, t["lottery_results"].ry("winner_member_id")), (988, 1022), (350, 1022), (350, mb)])
    for tb in T.values():
        draw_table(s, tb)
    # title strip / legend
    s.text(8, 30, "Crow's-foot notation. Every table is shown with its primary key, all foreign keys and its principal columns.",
           size=13, anchor="start", italic=True, fill="#333")
    lx, ly = xD, 1075
    s.rect(lx, ly, 240, 118, fill="#FFFFFF", rx=3, sw=1.1, dash="4,3")
    s.text(lx + 10, ly + 20, "Legend", size=13.5, anchor="start", weight="bold")
    s.poly([(lx + 70, ly + 40), (lx + 12, ly + 40)], start="many", end="one", sw=1.2)
    s.text(lx + 80, ly + 44, "one (left) to many (right)", size=12, anchor="start")
    s.text(lx + 10, ly + 66, "PK primary key, FK foreign key", size=12, anchor="start")
    s.text(lx + 10, ly + 86, "\u2192 users: FK to users (no line drawn)", size=12, anchor="start")
    s.text(lx + 10, ly + 106, "ref: logical reference, no FK constraint", size=12, anchor="start")
    return s, "f35_er"

if __name__ == "__main__":
    for w in which:
        if w not in globals():
            continue
        s, name = globals()[w]()
        svg = os.path.join(OUT, name + ".svg"); png = os.path.join(OUT, name + ".png")
        size = s.save(svg, rotate=getattr(s, "rotate", False))
        ok = render(svg, png, size)
        print(name, size, "rendered" if ok else "FAILED")
