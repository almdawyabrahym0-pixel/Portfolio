#!/usr/bin/env python3
"""Build Ibrahim's CV as a PDF.

The CV used to exist only as a finished PDF, so every change meant editing the
PDF by hand. This script is the source: it reproduces the current layout and
wording and writes Ibrahim_Al-Maadawi_CV.pdf at the repository root.

    python3 cv/build_cv.py                     # writes ../Ibrahim_Al-Maadawi_CV.pdf
    python3 cv/build_cv.py --out /tmp/cv.pdf   # writes somewhere else, for review

Requires reportlab (pip install reportlab).
"""

import argparse
import os

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    HRFlowable,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

PAGE_WIDTH, PAGE_HEIGHT = A4
MARGIN_X = 62.4
MARGIN_TOP = 24
MARGIN_BOTTOM = 38
CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN_X

INK = colors.black
SOFT = colors.HexColor("#333333")

NAME = "Ibrahim Hassan Al-Maadawi"
ROLE = "Data Analyst"
CONTACT = "almdawyabrahym0@gmail.com | Tanta, Egypt | +201016187009"
LINKS = (
    "https://linkedin.com/in/ibrahim-al-maadawi-400825404 | "
    "https://github.com/almdawyabrahym0-pixel"
)

SUMMARY = (
    "Data Analyst with a strong foundation in Business Information Systems. Proven track "
    "record in transforming complex datasets into actionable insights using Python, SQL, and "
    "Power BI. Experienced in delivering end-to-end analytics solutions, from data cleaning to "
    "building interactive dashboards, for 10+ freelance clients and collaborative projects. "
    "Eleven projects are listed below: ten with a live dashboard and one with a live demo."
)

PORTFOLIO_LINE = "Portfolio: almdawyabrahym0-pixel.github.io/Portfolio"

EXPERIENCE = [
    {
        "title": "Coordinator & Chief Marketing Officer",
        "dates": "Current",
        "org": "LearnEra",
        "bullets": [
            "Run marketing for a tech-education startup: campaigns, brand identity and student "
            "acquisition.",
            "Coordinate the team and the course programme day to day.",
            "Track course performance and marketing return with data instead of guesswork.",
        ],
    },
    {
        "title": "Business Intelligence Intern",
        "dates": "11/2025 \u2013 06/2026",
        "org": "Digital Egypt Pioneers Initiative | Cairo, Egypt",
        "bullets": [
            "Designed the Trek BI Portal's data warehouse and built its schema, structuring the "
            "data so it flowed cleanly from source tables into a single reporting model.",
            "Developed the Gold Views that the team's Power BI dashboards and Streamlit "
            "self-service platform were built on, giving both one consistent reporting layer.",
            "Collaborated with a cross-functional team across the project lifecycle, from raw "
            "data engineering to production, and defined 5+ core Key Performance Indicators "
            "(KPIs) aligned with business objectives.",
        ],
    },
    {
        "title": "Data Analyst",
        "dates": "02/2026 \u2013 Present",
        "org": "Freelancer | Remote",
        "bullets": [
            "Delivered end-to-end analytics for 10+ clients, from raw files in Python to a Power "
            "BI or Excel dashboard.",
            "Wrote the T-SQL views behind them with multi-table joins, subqueries, CTEs and "
            "RANK() window functions, and optimized query performance.",
            "Automated preprocessing in Python (Pandas) across 15,000+ rows of raw data, "
            "replacing manual spreadsheet steps.",
        ],
    },
]

EDUCATION = [
    {
        "title": "High Institute for Computers and Management Information Systems (HICMIS)",
        "dates": "09/2024 \u2013 Present",
        "org": "Bachelor of Engineering, Business",
        "bullets": [
            "Relevant Coursework: Data Analysis, Database Management, Marketing Principles, "
            "Information Systems",
        ],
    },
]

SKILLS = [
    ("Programming &amp; Query Languages",
     "Python (Pandas, NumPy, Matplotlib, Seaborn), SQL Server / T-SQL, MySQL, Oracle"),
    ("Data Warehousing &amp; Modeling",
     "Data Warehouse Design, Schema Design, Gold Views, ETL"),
    ("Data Visualization &amp; BI",
     "Power BI, Tableau, Advanced Excel (PivotTables, Pivot Charts, Power Query, "
     "VLOOKUP/XLOOKUP, Slicers &amp; Timelines)"),
    ("Tools &amp; Platforms", "Git, GitHub, Jupyter Notebooks, Nafezly, Khamsat, Mostaql"),
    ("Cloud &amp; ETL", "AWS, Azure, Google Cloud, ETL Pipelines"),
    ("Core Competencies",
     "Data Cleaning, Data Analysis, Exploratory Data Analysis (EDA), Statistical Analysis, "
     "Requirements Gathering"),
]

PROJECTS = [
    {
        "title": "DA.HEMA Intelligence \u2014 Decision Intelligence Platform",
        "tech": "Python, FastAPI, SQLAlchemy, PostgreSQL, pytest",
        "bullet": "Built a self-hosted decision platform: imports CSV, XLSX and JSON up to "
                  "200,000 rows with a quality report, forecasts with the error it was scored on, "
                  "optimises purchase plans under a budget and a storage limit, and records every "
                  "decision until a named person approves it \u2014 SQLAlchemy 2 and Alembic over "
                  "SQLite or PostgreSQL, seven server-enforced roles and 745 test functions.",
        "link": "github.com/almdawyabrahym0-pixel/DA.HEMA-INTELLIGENCE",
        "live": True,
        "live_label": "Live demo",
    },
    {
        "title": "Global BMW Sales Analysis",
        "tech": "Python (Pandas), Data Visualization",
        "bullet": "Processed and analyzed 6+ years of global BMW car sales data (2018-2025) using "
                  "Python (Pandas), extracting strategic growth patterns and identifying "
                  "top-performing vehicle models.",
        "link": "github.com/almdawyabrahym0-pixel/Data-analysis-for-the-BMW-brand",
        "live": True,
    },
    {
        "title": "Spotify App Data Analysis",
        "tech": "Python, Data Wrangling",
        "bullet": "Cleaned and analyzed 100 Spotify tracks carrying 252.46bn streams, finding Pop "
                  "on 17 of the 100 tracks and the US supplying 52 artists against the UK\u2019s 18.",
        "link": "github.com/almdawyabrahym0-pixel/Spotify-application-data-analysis",
        "live": True,
    },
    {
        "title": "International School Performance Dashboard",
        "tech": "Power BI, Business Intelligence",
        "bullet": "Designed and developed an interactive Power BI dashboard to track student and "
                  "institutional performance metrics, translating complex educational data into "
                  "5+ actionable key performance indicators (KPIs).",
        "link": "github.com/almdawyabrahym0-pixel/School-Performance-KPI-Analysis",
        "live": True,
    },
    {
        "title": "Chocolate Sales Analysis",
        "tech": "Excel, Power BI, Data Analytics",
        "bullet": "Analyzed the end-to-end sales lifecycle of a chocolate company using advanced "
                  "Excel and Power BI, evaluating product profitability to support data-driven "
                  "sales strategies.",
        "link": "github.com/almdawyabrahym0-pixel/Chocolate-Sales-Analysis",
        "live": True,
    },
    {
        "title": "AI Tools Market Analysis",
        "tech": "Data Research, Market Analytics",
        "bullet": "Conducted a comprehensive market study comparing the capabilities of 500 AI "
                  "tools, extracting technological trends and market growth trajectories.",
        "link": "github.com/almdawyabrahym0-pixel/AI-tools-market-analysis",
        "live": True,
    },
    {
        "title": "World Cup 2026 Data Analysis",
        "tech": "Python, SQL Server, Dashboard",
        "bullet": "Analysed 54,600 player-match rows across 1,050 matches and 48 teams in Pandas and "
                  "SQL Server, then shipped a filterable dashboard on GitHub Pages: 3,024 goals "
                  "at 2.88 a match.",
        "link": "github.com/almdawyabrahym0-pixel/world-cup-2026-data-analysis",
        "live": True,
    },
    {
        "title": "Social Pulse: Teen Mental Health Analytics",
        "tech": "Social Media Data Analysis, Statistical Insight",
        "bullet": "Delivered a correlational study examining how social media use relates to "
                  "adolescent sleep, stress and academic performance, linking 1,200 records to "
                  "behavioral patterns.",
        "link": "github.com/almdawyabrahym0-pixel/Social-Pulse-Teen-Mental-Health-Analytics",
        "live": True,
    },
    {
        "title": "LinkedIn Job Market Analysis",
        "tech": "Python, SQL Server, Streamlit, Dashboard",
        "bullet": "Audited 123,849 LinkedIn postings in Pandas, modelled them in SQL Server across "
                  "raw, staging and core layers, and shipped a filterable dashboard on GitHub Pages: "
                  "247,005 applications on 1,785,765 views, 13.83%.",
        "link": "github.com/almdawyabrahym0-pixel/LinkedIn-data-analysis",
        "live": True,
    },
    {
        "title": "Olist Marketplace Analytics",
        "tech": "Python, DuckDB, dbt, SQL, Streamlit, Plotly dashboard",
        "bullet": "Modelled 99,441 marketplace orders in DuckDB and dbt across staging, "
                  "intermediate and mart layers with tests on every key, analysed them in five "
                  "notebooks, and shipped a six-page Streamlit app plus a static Plotly dashboard: "
                  "R$13.22m of product revenue on 96,478 delivered orders at a 4.09 average review "
                  "score.",
        "link": "github.com/almdawyabrahym0-pixel/olist-advanced-analytics",
        "live": True,
    },
    {
        "title": "B.Laban Business Intelligence",
        "tech": "Python ETL, SQL Server, Power BI PBIP, Streamlit, Plotly dashboard",
        "bullet": "Modelled a full year of dessert-retail sales in Pandas and SQL Server and "
                  "reported them through a six-page Power BI project with 80 DAX measures and a "
                  "static Plotly dashboard: EGP 9.4m net sales on 36,937 completed orders across "
                  "30 branches at a 55.7% gross margin.",
        "link": "github.com/almdawyabrahym0-pixel/BLaban-BI-Analysis",
        "live": True,
    },
]

LANGUAGES = [("Arabic", "Primary language"),
             ("English", "Professional Working Proficiency")]

CERTIFICATIONS = [
    {
        "title": "Business Intelligence (BI) Professional Track",
        "dates": "",
        "org": "Digital Egypt Pioneers Initiative (DEPI)",
        "bullets": [
            "Completed an intensive training track focused on the business intelligence "
            "lifecycle, from data engineering to deploying the &quot;Trek BI Portal&quot; project.",
        ],
    },
    {
        "title": "Business English Track, Round 4",
        "dates": "11/2025 \u2013 07/2026",
        "org": "Digital Egypt Pioneers Initiative (DEPI), delivered by Berlitz",
        "bullets": [
            "Completed a business English training track delivered by Berlitz under the Digital "
            "Egypt Pioneers Initiative.",
        ],
    },
    {
        "title": "LinkedIn Content and Creative Design Certification",
        "dates": "",
        "org": "LinkedIn Marketing Academy",
        "bullets": [
            "Certification in content creation and creative design on LinkedIn, valid to "
            "December 2028.",
        ],
    },
    {
        "title": "7D Summit 2026 - Certificate of Participation",
        "dates": "11/2026",
        "org": "",
        "bullets": [
            "Certificate of participation in the 7D Summit 2026, held on 24 November 2026.",
        ],
    },
]


def styles():
    base = dict(fontName="Times-Roman", fontSize=10, leading=12, textColor=INK)
    return {
        "name": ParagraphStyle("name", fontName="Times-Bold", fontSize=24, leading=28,
                               alignment=TA_CENTER, textColor=INK, spaceAfter=2),
        "role": ParagraphStyle("role", fontName="Times-Italic", fontSize=14, leading=17,
                               alignment=TA_CENTER, textColor=INK, spaceAfter=8),
        "contact": ParagraphStyle("contact", fontName="Times-Roman", fontSize=10.5, leading=14,
                                  alignment=TA_CENTER, textColor=INK),
        "links": ParagraphStyle("links", fontName="Times-Roman", fontSize=10, leading=14,
                                alignment=TA_CENTER, textColor=INK, spaceAfter=4),
        "section": ParagraphStyle("section", fontName="Helvetica-Bold", fontSize=12.5,
                                  leading=14, alignment=TA_LEFT, textColor=INK,
                                  spaceBefore=2, spaceAfter=1),
        "body": ParagraphStyle("body", alignment=TA_JUSTIFY, **base),
        "title": ParagraphStyle("title", fontName="Times-Bold", fontSize=10.5, leading=12,
                                textColor=INK),
        "dates": ParagraphStyle("dates", fontName="Times-Bold", fontSize=10.5, leading=12,
                                alignment=2, textColor=INK),
        "org": ParagraphStyle("org", fontName="Times-Italic", fontSize=10, leading=11.5,
                              textColor=INK, spaceBefore=0),
        "bullet": ParagraphStyle("bullet", leftIndent=13, bulletIndent=2, spaceBefore=0,
                                 alignment=TA_LEFT, **base),
        "proj": ParagraphStyle("proj", leftIndent=13, bulletIndent=2, spaceBefore=0,
                               alignment=TA_LEFT, **dict(base, leading=10.5)),
        "repo": ParagraphStyle("repo", fontName="Times-Roman", fontSize=9.5, leading=10,
                               textColor=SOFT),
    }


def section(name, st):
    """A section heading with the rule under it."""
    return [
        Paragraph(name, st["section"]),
        HRFlowable(width="100%", thickness=1, color=INK, spaceBefore=0, spaceAfter=4),
    ]


def head_row(title, dates, st):
    """Bold title on the left, bold dates on the right."""
    table = Table(
        [[Paragraph(title, st["title"]), Paragraph(dates, st["dates"])]],
        colWidths=[CONTENT_WIDTH * 0.80, CONTENT_WIDTH * 0.20],
    )
    table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    return table


def entries(items, st, gap=3, inline_org=False):
    """Experience / education / certification blocks."""
    flow = []
    for item in items:
        block = [head_row(item["title"], item["dates"], st)]
        bullets = list(item["bullets"])
        if item.get("org"):
            if inline_org and bullets:
                bullets[0] = '<i>%s.</i> %s' % (item["org"], bullets[0])
            elif not inline_org:
                block.append(Paragraph(item["org"], st["org"]))
        for b in bullets:
            block.append(Paragraph(b, st["bullet"], bulletText="\u2022"))
        flow.append(KeepTogether(block))
        flow.append(Spacer(1, gap))
    return flow


def build(path):
    st = styles()
    doc = BaseDocTemplate(
        path,
        pagesize=A4,
        leftMargin=MARGIN_X,
        rightMargin=MARGIN_X,
        topMargin=MARGIN_TOP,
        bottomMargin=MARGIN_BOTTOM,
        title="Ibrahim Hassan Al-Maadawi Resume",
        subject="Data Analyst CV",
        author="Ibrahim Hassan Al-Maadawi",
    )
    frame = Frame(MARGIN_X, MARGIN_BOTTOM, CONTENT_WIDTH,
                  PAGE_HEIGHT - MARGIN_TOP - MARGIN_BOTTOM, id="body",
                  leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([PageTemplate(id="cv", frames=[frame])])

    story = [
        Paragraph(NAME, st["name"]),
        Paragraph(ROLE, st["role"]),
        Paragraph(CONTACT, st["contact"]),
        Paragraph(LINKS, st["links"]),
        Spacer(1, 4),
    ]

    story += section("SUMMARY", st)
    story.append(Paragraph(SUMMARY, st["body"]))
    story.append(Paragraph(PORTFOLIO_LINE, st["body"]))

    story += section("PROFESSIONAL EXPERIENCE", st)
    story += entries(EXPERIENCE, st)

    story += section("EDUCATION", st)
    story += entries(EDUCATION, st)

    story += section("SKILLS", st)
    story.append(Paragraph("Technical Skills", st["title"]))
    for label, rest in SKILLS:
        story.append(Paragraph("<b>%s:</b> %s" % (label, rest), st["bullet"], bulletText="\u2022"))

    story += section("PROJECTS", st)
    for p in PROJECTS:
        tail = p["link"] + (" \u00b7 " + p.get("live_label", "Live dashboard") if p["live"] else "")
        block = [
            Paragraph(p["title"], st["title"]),
            Paragraph(p["tech"], st["org"]),
            Paragraph(p["bullet"], st["proj"], bulletText="\u2022"),
            Paragraph(tail, st["repo"]),
        ]
        story.append(KeepTogether(block))
        story.append(Spacer(1, 0))

    story += section("LANGUAGES", st)
    story.append(Paragraph(
        "  \u00b7  ".join("<b>%s</b> \u2014 %s" % (name, level) for name, level in LANGUAGES),
        st["body"]))

    story += section("CERTIFICATIONS", st)
    story += entries(CERTIFICATIONS, st, gap=0, inline_org=True)

    doc.build(story)
    return path


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    default_out = os.path.join(os.path.dirname(here), "Ibrahim_Al-Maadawi_CV.pdf")
    ap = argparse.ArgumentParser(description="Build Ibrahim's CV PDF.")
    ap.add_argument("--out", default=default_out, help="output PDF path")
    args = ap.parse_args()
    path = build(args.out)
    print("wrote %s" % path)


if __name__ == "__main__":
    main()
