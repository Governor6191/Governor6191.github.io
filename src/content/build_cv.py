"""Generate both public CVs from site.json and cv.json. No private input files.

Requires Python 3.10+, reportlab, fonttools and brotli.
From the repo root run python src/content/build_cv.py, then npm run build.
"""

import json
import os
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from urllib.parse import urljoin

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as ReportFont
from reportlab.pdfgen.canvas import Canvas

HERE = Path(__file__).resolve().parent
DEST = HERE.parent.parent / "assets" / "cv"
SITE = json.loads((HERE / "site.json").read_text(encoding="utf-8"))
CV = json.loads((HERE / "cv.json").read_text(encoding="utf-8"))
WIDTH, HEIGHT = letter
LEFT, RIGHT = 41, WIDTH - 41
SPACE = RIGHT - LEFT
INK, COPY, BLUE, GRAY, RULE = map(HexColor, [
    "#14171e", "#252b36", "#1647d2", "#475268", "#c9d2e0"
])
KNUST = "Kwame Nkrumah University of Science and Technology"
WORK = {item["id"]: (group, item)
        for group in ("research", "projects") for item in SITE[group]}


def font(name, file, weight=None):
    """Reuse the site's local OFL fonts, embedding only glyphs used by the CV."""
    face = TTFont(HERE.parent / "identity" / file, recalcTimestamp=False)
    if weight:
        instantiateVariableFont(face, {"wght": weight}, inplace=True, updateFontNames=True)
    face.flavor = None
    buf = BytesIO()
    face.save(buf)
    buf.seek(0)
    pdfmetrics.registerFont(ReportFont(name, buf))


def clean(text):
    return text.replace("–", "-").replace("·", "/")


def width(text, face, size):
    return pdfmetrics.stringWidth(clean(text), face, size)


class CVPage:
    def __init__(self, pdf, category, page, size, spacing):
        self.pdf, self.size, self.spacing = pdf, size, spacing
        self.y = HEIGHT - 56
        self.word(SITE["name"], "Bold", 23, INK, LEFT + 35)
        self.word(category.upper() + " CV", "Mono", 9, BLUE, RIGHT, right=True)
        self.mark()
        self.y -= 21
        x = LEFT
        for title, url in [
            (SITE["email"], "mailto:" + SITE["email"]),
            (CV["website"].split("//")[1].strip("/"), CV["website"]),
            ("GitHub", SITE["github"]),
            ("LinkedIn", SITE["linkedin"])
        ]:
            x += self.word(title, "Body", 9.3, BLUE, x, url=url) + 16
        self.word(SITE["location"], "Body", 9.3, GRAY, RIGHT, right=True)
        self.y -= 12
        self.line(LEFT, self.y)
        self.number = page
        self.y = HEIGHT - 108

    def mark(self):
        """Draw the original CV monogram in vector form."""
        p = self.pdf
        p.saveState()
        p.translate(LEFT, self.y + 20)
        p.scale(.68, -.68)
        p.transform(1, 0, -.286745, 1, 5.45, 0)
        p.setStrokeColor(BLUE)
        p.setLineWidth(2.5)
        for n, x1, x2 in [(0, 1, 27), (4, 6.4, 31.6), (8, 11, 37)]:
            y1, y2, y3 = 2 + n, 23 - n, 28 + n
            path = p.beginPath()
            path.moveTo(32, y1)
            path.lineTo(15, y1)
            path.curveTo(x1, y1, x1, y2, 15, y2)
            path.lineTo(23, y2)
            path.curveTo(x2, y2, x2, y3, 23, y3)
            path.lineTo(6, y3)
            p.drawPath(path)
        p.restoreState()

    def word(self, text, face="Body", size=10, color=COPY, x=LEFT, *, right=False, url=None):
        length = width(text, face, size)
        if right:
            x -= length
        if x < LEFT - .5 or x + length > RIGHT + .5:
            raise ValueError(f"Line exceeds page width: {text}")
        self.pdf.setFont(face, size)
        self.pdf.setFillColor(color)
        self.pdf.drawString(x, self.y, clean(text))
        if url:
            self.pdf.linkURL(url, (x, self.y - 2, x + length, self.y + size),
                             relative=0, thickness=0)
        return length

    def line(self, x, y):
        self.pdf.setStrokeColor(RULE)
        self.pdf.setLineWidth(.6)
        self.pdf.line(x, y, RIGHT, y)

    def section(self, heading):
        self.y -= self.spacing
        used = self.word(heading.upper(), "Mono", 9.7, BLUE)
        self.line(LEFT + used + 10, self.y + 3)
        self.y -= self.spacing + 9

    def paragraph(self, text):
        for line in simpleSplit(clean(text), "Body", self.size, SPACE):
            self.word(line, "Body", self.size)
            self.y -= self.size * 1.34
        self.y -= self.spacing * .85

    def entry(self, title, detail="", date="", href=None):
        title_width = self.word(title, "Bold", self.size + .55, INK, url=href)
        detail_width = 0
        if detail:
            detail_width = self.word(detail, "Body", self.size, GRAY, LEFT + title_width + 7) + 7
        date_width = self.word(date, "Mono", 8.15, BLUE if href else GRAY,
                               RIGHT, right=True, url=href)
        if title_width + detail_width + date_width + 8 > SPACE:
            raise ValueError(f"Title and date overlap: {title}")
        self.y -= self.size * 1.34

    def education(self, extended=None):
        self.section("Education")
        for i, degree in enumerate(SITE["education"]):
            org = degree["org"]
            if org == KNUST:
                org += " (KNUST)"
            self.entry(degree["title"], org, degree["dates"])
            if extended:
                self.paragraph(extended[i])
            else:
                self.y -= self.spacing * .6

    def roles(self, heading, selected):
        self.section(heading)
        for org, description in selected.items():
            job = next(r for r in SITE["experience"] if r["org"].replace(KNUST, "KNUST") == org)
            self.entry(job["title"], org, job["dates"].replace(" - ", "-").replace(" – ", "-"))
            self.paragraph(description)

    def work(self, items):
        for code, description in items:
            if code == "treasury-pca":
                self.entry("U.S. Treasury yield curve modeling", date="GitHub",
                           href="https://github.com/Governor6191/treasury-pca")
                self.paragraph(description)
                continue
            group, item = WORK[code]
            url = urljoin(CV["website"], f"{group}/{code}/")
            if code == "tmc-math-hub":
                url = item["links"][0]["href"]
            elif code in {"pca", "sample-referrals"}:
                url = None
            label = item.get("status", "View project")
            self.entry(item["title"], date=label, href=url)
            self.paragraph(description)

    def skills(self, groups, languages=None):
        self.section("Skills and languages" if languages else "Technical skills")
        rows = [(row["label"], ", ".join(row["items"])) for row in SITE["skills"][:groups]]
        if languages:
            rows.append(("Languages", languages))
        for label, items in rows:
            self.word(label, "Bold", self.size, INK)
            self.word(items, "Body", self.size, COPY, LEFT + 131)
            self.y -= self.size * 1.34 + self.spacing * .33

    def finish(self, page):
        margin = self.y + self.size
        print(f"{page} bottom margin: {margin:.1f} pt")
        if margin < (31 if page == "Professional" else 48):
            raise ValueError(f"Content exceeds {page} page. Shorten the copy before rebuilding.")
        if page.startswith("Academic"):
            self.y = 25
            self.word(SITE["name"], "Mono", 8, GRAY)
            self.word(f"Academic CV    {self.number} / 2", "Mono", 8, GRAY, RIGHT, right=True)
        self.pdf.showPage()


def generate(category):
    out = BytesIO()
    pdf = Canvas(out, pagesize=letter, lang="en-US", pageCompression=1, invariant=True)
    pdf.setTitle(f"{SITE['name']} - {category.title()} CV")
    pdf.setAuthor(SITE["name"])
    pdf.setCreator(SITE["name"])
    pdf.setSubject(SITE["description"])
    data = CV[category]
    if category == "professional":
        p = CVPage(pdf, category, 1, 10.15, 7.7)
        p.paragraph(data["profile"])
        p.education()
        p.skills(5)
        p.section("Selected projects")
        p.work(data["work"])
        p.roles("Relevant experience", data["experience"])
        p.finish("Professional")
    else:
        p = CVPage(pdf, category, 1, 10.55, 8.8)
        p.paragraph(data["profile"])
        p.education(data["education"])
        p.section("Mathematical research")
        p.work(data["research"])
        p.section("Selected data science projects")
        p.work(data["projects"])
        p.finish("Academic 1")
        p = CVPage(pdf, category, 2, 10.55, 10.25)
        p.roles("Teaching and research experience", data["teaching"])
        p.section("Mentoring and educational resources")
        p.work([("sample-referrals", data["supervision"]),
                ("tmc-math-hub", data["educationalProject"])])
        p.roles("Additional experience", data["experience"])
        p.skills(5, data["languages"])
        p.finish("Academic 2")
    pdf.save()
    return out.getvalue()


if __name__ == "__main__":
    # Save the UTC calendar date without local time or time zone.
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    os.environ.setdefault("SOURCE_DATE_EPOCH", str(int(today.timestamp())))
    font("Body", "manrope.woff2", 500)
    font("Bold", "manrope.woff2", 800)
    font("Mono", "ibm-plex-mono.woff2")
    files = {key: generate(key) for key in ["professional", "academic"]}
    DEST.mkdir(parents=True, exist_ok=True)
    for key, content in files.items():
        (DEST / f"{key}.pdf").write_bytes(content)
