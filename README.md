# Portfolio

My personal portfolio site: a one-page, bilingual (English / Arabic) showcase of my data analytics work, BI dashboards and services. Plain HTML, CSS and JavaScript in a single file, with no build step.

## What's in this repository

| File | What it is |
| --- | --- |
| `index.html` | The whole site: layout, styles, English/Arabic switching, project modals and the contact form |
| `Ibrahim_Al-Maadawi_CV.pdf` | My CV (the same file also sits in [Data-Analytics-CV](https://github.com/almdawyabrahym0-pixel/Data-Analytics-CV)) |
| `cv/build_cv.py` | The CV's source: edit this and rerun it to regenerate the PDF |
| `hero-banner.png` | The banner image on the home section |
| `logo-da-hema.png` | The DA.HEMA logo |
| `profile-photo.jpeg` | My photo |

## Sections

- **Home**: name, role and a short pitch
- **About**: background, studies and what I do at LearnEra
- **LearnEra**: my role there as Coordinator and CMO
- **Tools**: Power BI, Python, SQL Server, Excel, Tableau
- **Services**: BI and dashboard design, marketing analytics, SQL architecture, exploratory analysis
- **Works**: project cards with filters (All / Power BI / Python & EDA / SQL & Excel) and a details modal per project
- **Contact**: email, LinkedIn, GitHub, Telegram and phone, plus a message form

## Features

- English/Arabic toggle with a right-to-left Arabic layout
- Light and dark theme switch
- Filterable project grid, with a modal per project
- Contact form that sends through Formspree
- Responsive layout for mobile

## Viewing it locally

Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8000
```

Then open `http://localhost:8000`.

The page loads Tailwind, Font Awesome, Google Fonts and AOS from CDNs, so it needs an internet connection to look right.

## Publishing it

Enable GitHub Pages for this repository on the `main` branch, root folder.

## The CV

The CV is generated, not hand-edited. `cv/build_cv.py` holds its content and layout and writes `Ibrahim_Al-Maadawi_CV.pdf` at the repository root:

```
python -m pip install reportlab
python cv/build_cv.py                      # writes Ibrahim_Al-Maadawi_CV.pdf
python cv/build_cv.py --out /tmp/cv.pdf    # or somewhere else, to review first
```

## Contact

[almdawyabrahym0@gmail.com](mailto:almdawyabrahym0@gmail.com) · [LinkedIn](https://linkedin.com/in/ibrahim-al-maadawi-400825404) · [GitHub](https://github.com/almdawyabrahym0-pixel)
