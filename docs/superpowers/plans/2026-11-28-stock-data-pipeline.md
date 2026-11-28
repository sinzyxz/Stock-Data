# แผน cleanup Stock Data และเตรียมพร้อมสำหรับเว็บไซต์

> **สำหรับผู้ดำเนินการ:** ใช้ทักษะย่อย `superpowers:subagent-driven-development` (แนะนำ) หรือ `superpowers:executing-plans` เพื่อทำงานทีละ task ขั้นตอนใช้ checkbox (`- [ ]`) เพื่อติดตามงาน

**เป้าหมาย:** ถอดส่วน intraday ที่ใช้งานไม่ได้และไฟล์ส่วนเกิน อธิบายสถานะปัจจุบันเทียบกับ Data Engineer Roadmap และจัดทำแผนพัฒนาเป็นลำดับเพื่อเตรียมให้เว็บไซต์ใช้ข้อมูลได้ในอนาคต

**สถาปัตยกรรม:** คง Python batch workflow สำหรับข้อมูล FMP daily EOD, PostgreSQL และการวิเคราะห์แนวรับ–แนวต้าน ถอด intraday ingestion จาก CLI และ transform โดยคงแท่งราคาที่สร้างจาก daily data ปรับเอกสารภาษาไทยให้แยกความสามารถที่มีแล้วออกจากงาน API/เว็บไซต์ที่ยังเป็นแผน

**เทคโนโลยี:** Python 3.12, pandas, PostgreSQL, FMP daily EOD API, pytest, GitHub Actions, Markdown

**เอกสารออกแบบ:** `docs/superpowers/specs/2026-11-28-stock-data-pipeline-design.md`

## ข้อกำหนดร่วม

- คง Python 3.12, pandas, PostgreSQL, FMP daily EOD และ batch pipeline ปัจจุบันเป็นฐาน
- คงช่วงเวลา `D`, `W`, `M`, `3M`, `6M` และ `12M`
- ลบ `--with-intraday`, pipeline step `intraday`, โค้ด transform intraday และโมดูล ingestion intraday
- คง `psycopg2-binary`; ลบเฉพาะ direct requirements ที่ไม่ใช้ ได้แก่ `psycopg`, `psycopg-binary` และ SQLAlchemy
- ลบเฉพาะ `src/.github/a` และ `src/.github/workflows/tests.yml`; คง `.github/workflows/tests.yml`
- งานนี้ยังไม่สร้าง API, frontend, scheduler หรือ cloud deployment
- ห้ามรับประกันประวัติครบถ้วนขณะที่คำขอข้อมูลยังติดเพดาน 5,000 แถวจากผู้ให้บริการ

## จุดที่ต้องตรวจทาน

- **ยังมีทางเข้าฟีเจอร์ intraday หรือไม่:** CLI help, ตัวเลือก step, imports, transform helpers และเอกสารต้องไม่ทำให้เข้าใจว่ารองรับ 1H/4H ให้ค้น `intraday`, `with-intraday`, `1H`, `4H`; สิ่งที่เหลือได้ต้องเป็นข้อความอธิบายข้อจำกัด ไม่ใช่โค้ดที่เรียกใช้ได้
- **การทำงานรายวันเปลี่ยนไปหรือไม่:** output รายวันและช่วงเวลาที่รวมต่อยังต้องเป็น `D`, `W`, `M`, `3M`, `6M`, `12M` และคง logic aggregation/completeness เดิม ตรวจ diff ว่าลบเฉพาะทาง intraday
- **ลบ dependency ผิดตัวหรือไม่:** เก็บ `psycopg2-binary` เพราะ source import `psycopg2`; ลบเฉพาะ psycopg v3 และ SQLAlchemy จาก requirements
- **ลบ workflow ผิดตำแหน่งหรือไม่:** workflow หลัก `.github/workflows/tests.yml` ต้องยังอยู่ และเป็น workflow เดียว
- **README ระบุความสามารถผิดหรือไม่:** แยกของที่ทำแล้วจากแผน ระบุเพดานข้อมูล, พฤติกรรม quality check และสมมติฐานเรื่องเวลาปิดแท่ง daily ให้ตรงกับ source

---

### Task 1: ถอดโค้ด intraday และไฟล์ส่วนเกินที่ยืนยันแล้ว

**ไฟล์:**
- แก้ไข: `src/main.py`
- แก้ไข: `src/transform/build_bars.py`
- แก้ไข: `requirements.txt`
- ลบ: `src/ingestion/ingest_intraday.py`
- ลบ: `src/.github/a`
- ลบ: `src/.github/workflows/tests.yml`

**สัญญาระหว่างส่วนต่าง ๆ:**
- ใช้: `ingest_prices.main`, `build_bars.main`, ชื่อ step ของ pipeline รายวัน และ imports ของ `psycopg2`
- ได้ผลลัพธ์: CLI มี steps `daily`, `build`, `quality_files`, `load`, `quality_db`, `zones`; `build_symbol(symbol, daily_dir=RAW_DAILY_DIR)` สร้างเฉพาะแท่งรายวันและแท่งที่รวมจาก daily data

- [x] **ขั้นที่ 1: ถอด orchestration intraday จาก `src/main.py`**

ลบ import `ingest_intraday`, รายการ step ดังกล่าว, argument `--with-intraday` และ logic เลือก step ที่เกี่ยวกับ intraday แก้ docstring ให้แสดงเฉพาะวิธีรัน daily pipeline และโมดูลตั้งค่าที่เหลือ

- [x] **ขั้นที่ 2: ถอด transform intraday จาก `src/transform/build_bars.py`**

ลบ `RAW_INTRADAY_DIR`, `MARKET_TZ`, `INTRADAY`, `intraday_bars`, parameter `intraday_dir` และ loop ที่สร้างแท่ง intraday คง `prepare`, daily `D` bars, `RESAMPLED`, `period_end`, `_complete` และ `resample_daily` ตามเดิม

- [x] **ขั้นที่ 3: ลบไฟล์และ dependencies ที่ยืนยันแล้วว่าไม่ใช้**

ลบโมดูล ingestion intraday, ไฟล์หลงเหลือ `src/.github/a` และ workflow ซ้ำใต้ `src/.github/` เอา `psycopg`, `psycopg-binary` และ SQLAlchemy ออกจาก `requirements.txt`; คง `psycopg2-binary` และ requirements อื่นไว้

- [x] **ขั้นที่ 4: ตรวจ diff ของการ cleanup**

รัน: `git diff --check`
ผลที่คาดหวัง: ไม่พบ whitespace errors

รัน: `rg -n "with-intraday|ingest_intraday|RAW_INTRADAY_DIR|intraday_bars|psycopg-binary|^psycopg==|^SQLAlchemy==" src requirements.txt`
ผลที่คาดหวัง: ไม่พบข้อความที่ค้นหา

ใช้ `Test-Path .github/workflows/tests.yml` และ `Test-Path src/.github/a, src/.github/workflows/tests.yml, src/ingestion/ingest_intraday.py`
ผลที่คาดหวัง: workflow หลักยังอยู่ และ path ที่ระบุให้ลบทั้งสาม path คืนค่า `False`

---

### Task 2: ปรับ README ให้มีการเทียบ roadmap และแผนพัฒนา

**ไฟล์:**
- แก้ไข: `README.md`

**สัญญาระหว่างส่วนต่าง ๆ:**
- ใช้: code paths และข้อจำกัดจริงตาม Task 1 และเอกสารออกแบบ
- ได้ผลลัพธ์: เอกสารภาษาไทยอธิบาย pipeline ที่รองรับและแยกความสามารถปัจจุบันออกจากงานในอนาคต

- [x] **ขั้นที่ 1: แก้คำอธิบายขอบเขตและตัวอย่างคำสั่ง**

ลบคำสั่งและคำเตือนที่ทำให้เข้าใจว่ายังเรียก intraday option ได้ ระบุ FMP EOD รายวันและช่วงเวลาที่สร้างจากข้อมูลรายวัน `D`, `W`, `M`, `3M`, `6M`, `12M` ตรวจว่ารายการ pipeline และตัวอย่าง CLI ตรงกับ `src/main.py`

- [x] **ขั้นที่ 2: เพิ่มตารางเทียบกับ Data Engineer Roadmap**

เพิ่มตารางที่มีคอลัมน์ด้านความสามารถ, หลักฐานในโปรเจกต์, สถานะ/ช่องว่าง และความเกี่ยวข้องกับเว็บไซต์ ครอบคลุม Python, API ingestion, batch processing, SQL/PostgreSQL, transformations/modeling, data quality, tests/CI, Docker, orchestration, incremental/recovery, migrations, observability และ API/web serving ระบุว่า streaming/distributed processing พิจารณาเมื่อมีเหตุผลเรื่อง scale หรือ latency

- [x] **ขั้นที่ 3: เพิ่มแผนพัฒนาเป็นเฟส**

เรียงลำดับดังนี้: (1) ความน่าเชื่อถือของ ingestion ประวัติและ incremental, retries, นโยบาย quality failures, migrations และ tests; (2) scheduled operations, freshness monitoring, alerts, secret handling และ recovery; (3) read-only API contract สำหรับแท่งที่ปิดแล้วและผลวิเคราะห์ พร้อม validation, bounded queries, caching, CORS และ access control; (4) ออกแบบ UI หลังทราบความต้องการผู้ใช้; (5) เลือกเทคโนโลยี scale หลังวัดข้อมูลจริง ระบุทุกเฟสว่าเป็นแผน ยังไม่ได้ทำ

- [x] **ขั้นที่ 4: คงข้อจำกัดการทำงานและความถูกต้องของการติดตั้ง**

คงข้อมูลเพดาน 5,000 แถว, การขึ้นกับสิทธิ์/ความครอบคลุมของ FMP, สมมติฐานว่าควรรันหลังตลาดปิด และพฤติกรรมปัจจุบันที่ quality report ไม่ได้หยุด pipeline คงขั้นตอน `.env`, PostgreSQL local และคำเตือนด้านการลงทุน

- [x] **ขั้นที่ 5: ทวนข้อเท็จจริงและลิงก์ใน README**

รัน: `rg -n "with-intraday|1H/4H|intraday" README.md src`
ผลที่คาดหวัง: ไม่เหลือ executable references; หากกล่าวถึงการถอดหรือข้อจำกัด ต้องไม่โฆษณาคำสั่งที่ใช้ไม่ได้

รัน: `git diff --check`
ผลที่คาดหวัง: ไม่พบ whitespace errors

เทียบทุก command, path, timeframe และ workflow ในเอกสารกับ source tree ปัจจุบันด้วยตนเอง

---

### Task 3: ตรวจความสอดคล้องของขอบเขตและแผนทั้งหมด

**ไฟล์:**
- ทบทวน: `README.md`
- ทบทวน: `src/main.py`
- ทบทวน: `src/transform/build_bars.py`
- ทบทวน: `requirements.txt`
- ทบทวน: รายการไฟล์ที่ลบ

**สัญญาระหว่างส่วนต่าง ๆ:**
- ใช้: ผลงานจาก Task 1 และ Task 2
- ได้ผลลัพธ์: diff ที่ตรวจสอบได้ ไม่มีโค้ด intraday ที่ไม่รองรับ และไม่มีการลบไฟล์นอกขอบเขต

- [x] **ขั้นที่ 1: ตรวจ entry points ที่เหลือ**

รัน: `rg -n "intraday|with-intraday|1H|4H" . -g "!docs/superpowers/specs/**" -g "!docs/superpowers/plans/**"`
ผลที่คาดหวัง: ไม่พบ executable references; ข้อความอธิบายที่เหลือระบุชัดว่า feature ถูกถอด/ไม่รองรับ

- [x] **ขั้นที่ 2: ตรวจรายการลบและ dependencies**

รัน: `git status --short`
ผลที่คาดหวัง: การเปลี่ยนแปลงจำกัดที่ `README.md`, `src/main.py`, `src/transform/build_bars.py`, `requirements.txt`, เอกสารออกแบบ/แผนที่อนุมัติใน `docs/superpowers/` และการลบ `src/ingestion/ingest_intraday.py`, `src/.github/a`, `src/.github/workflows/tests.yml`

รัน: `rg -n "^psycopg2-binary|^psycopg==|^psycopg-binary==|^SQLAlchemy==" requirements.txt`
ผลที่คาดหวัง: มี `psycopg2-binary`; ไม่มีอีกสามรายการที่ไม่ได้ใช้

- [x] **ขั้นที่ 3: ตรวจ diff สุดท้าย**

รัน: `git diff --check`
ผลที่คาดหวัง: ไม่พบ whitespace errors และเมื่อดู transform diff แล้ว ยืนยันว่า logic รายวัน/การรวม timeframe ไม่เปลี่ยน ห้ามเพิ่มหรือรันทดสอบ เว้นแต่ผู้ใช้ร้องขอ
