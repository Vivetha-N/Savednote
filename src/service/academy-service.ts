import type { AcademyData } from "@/src/store/academy-store";

export function getAcademyData(): AcademyData {
  return {
    notes: [
      {
        id: "physics",
        subject: "Physics",
        summary:
          "Quantum mechanics and the behavior of particles at subatomic levels. Notes on wave-particle duality and uncertainty.",
        contentHtml:
          "<p>Quantum mechanics studies matter and energy at very small scales.</p><p><strong>Wave-particle duality</strong> explains how light and matter can behave like both waves and particles.</p><p><em>Uncertainty</em> remains a core principle when tracking position and momentum together.</p>",
        date: "2023-10-24",
        colorKey: "white",
        pinned: true,
        accentClass: "bg-white",
        icon: "PHY",
      },
      {
        id: "chemistry",
        subject: "Chemistry",
        summary:
          "Organic chemistry structures: alkanes, alkenes, and alkynes. Reaction mechanisms and bonding basics.",
        contentHtml:
          "<p>Organic chemistry focuses on carbon-based compounds and their reactions.</p><p><strong>Alkanes</strong>, <strong>alkenes</strong>, and <strong>alkynes</strong> are key hydrocarbon families.</p><p>Reaction pathways often depend on bond strength, stability, and catalysts.</p>",
        date: "2023-10-22",
        colorKey: "white",
        pinned: true,
        accentClass: "bg-white",
        icon: "CHE",
      },
      {
        id: "math",
        subject: "Math",
        summary:
          "Advanced calculus: integration by parts, Taylor series expansions, and multivariable differentiation.",
        contentHtml:
          "<p>Advanced calculus connects symbolic methods with geometric intuition.</p><p>Use <strong>integration by parts</strong> when a product becomes easier after differentiation and integration are split.</p><p>Taylor series can approximate complex functions near a chosen point.</p>",
        date: "2023-10-20",
        colorKey: "white",
        pinned: true,
        accentClass: "bg-white",
        icon: "MTH",
      },
      {
        id: "biology",
        subject: "Biology",
        summary:
          "Cellular respiration and ATP synthesis. Detailed diagrams of the mitochondria and the Krebs cycle.",
        contentHtml:
          "<p>Cellular respiration converts glucose into usable energy inside the cell.</p><p><strong>Mitochondria</strong> drive ATP production through the electron transport chain.</p><p>The Krebs cycle produces high-energy carriers needed for later stages.</p>",
        date: "2023-10-18",
        colorKey: "white",
        pinned: true,
        accentClass: "bg-white",
        icon: "BIO",
      },
      {
        id: "english",
        subject: "English",
        summary:
          "Analysis of Victorian literature. Themes of social class and industrialization in Great Expectations.",
        contentHtml:
          "<p>Victorian literature often explores class, morality, and social change.</p><p><strong>Great Expectations</strong> presents ambition and identity through Pip's growth.</p><p>Industrialization reshapes both setting and emotional tone across the novel.</p>",
        date: "2023-10-15",
        colorKey: "white",
        pinned: false,
        accentClass: "bg-white",
        icon: "ENG",
      },
    ],
    revision: [
      {
        id: "chem-revision",
        title: "Chemistry Revision",
        videos: 4,
        pinned: true,
        videoItems: [
          {
            id: "chem-bonding",
            title: "Chemical Bonding in 18 Minutes",
            source: "Exam Sprint Chemistry",
            duration: "18:42",
            thumbnailLabel: "BOND",
            thumbnailClass: "from-cyan-500 via-sky-500 to-indigo-700",
          },
          {
            id: "chem-periodic",
            title: "Periodic Trends You Should Never Miss",
            source: "Core Revision Lab",
            duration: "12:16",
            thumbnailLabel: "PT",
            thumbnailClass: "from-violet-500 via-fuchsia-500 to-rose-600",
          },
          {
            id: "chem-organic",
            title: "Organic Reactions Shortcut Map",
            source: "Chem Mastery",
            duration: "24:08",
            thumbnailLabel: "ORG",
            thumbnailClass: "from-emerald-500 via-lime-500 to-green-700",
          },
          {
            id: "chem-stoich",
            title: "Stoichiometry Problems Solved Fast",
            source: "Score More Academy",
            duration: "16:31",
            thumbnailLabel: "MOL",
            thumbnailClass: "from-amber-400 via-orange-500 to-red-600",
          },
        ],
      },
      {
        id: "physics-core",
        title: "Physics Core Concepts",
        videos: 5,
        pinned: false,
        videoItems: [
          {
            id: "physics-motion",
            title: "Motion Graphs Made Easy",
            source: "Physics Decode",
            duration: "14:22",
            thumbnailLabel: "MOTION",
            thumbnailClass: "from-blue-500 via-indigo-500 to-slate-800",
          },
          {
            id: "physics-laws",
            title: "Newton's Laws with Daily-Life Examples",
            source: "Concept Cracker",
            duration: "20:05",
            thumbnailLabel: "FORCE",
            thumbnailClass: "from-orange-400 via-amber-500 to-yellow-700",
          },
          {
            id: "physics-energy",
            title: "Work, Power and Energy Revision",
            source: "Physics Decode",
            duration: "17:48",
            thumbnailLabel: "ENERGY",
            thumbnailClass: "from-emerald-500 via-teal-500 to-cyan-700",
          },
          {
            id: "physics-light",
            title: "Ray Optics One-Shot Session",
            source: "Board Exam Prep",
            duration: "31:12",
            thumbnailLabel: "LIGHT",
            thumbnailClass: "from-fuchsia-500 via-pink-500 to-rose-700",
          },
          {
            id: "physics-current",
            title: "Current Electricity in One Go",
            source: "Quick Science Vault",
            duration: "22:44",
            thumbnailLabel: "CURRENT",
            thumbnailClass: "from-sky-500 via-blue-500 to-indigo-800",
          },
        ],
      },
      {
        id: "english-literature",
        title: "English Literature",
        videos: 3,
        pinned: false,
        videoItems: [
          {
            id: "english-themes",
            title: "Themes in Macbeth Explained Clearly",
            source: "Lit Notes Studio",
            duration: "13:57",
            thumbnailLabel: "MACBETH",
            thumbnailClass: "from-stone-500 via-neutral-600 to-slate-800",
          },
          {
            id: "english-poetry",
            title: "Poetic Devices Revision Crash Course",
            source: "Lit Notes Studio",
            duration: "11:19",
            thumbnailLabel: "POETRY",
            thumbnailClass: "from-purple-500 via-indigo-500 to-blue-800",
          },
          {
            id: "english-essay",
            title: "How to Structure a Strong Literature Essay",
            source: "Classroom Compass",
            duration: "09:44",
            thumbnailLabel: "ESSAY",
            thumbnailClass: "from-rose-400 via-orange-400 to-amber-600",
          },
        ],
      },
      {
        id: "important-mentions",
        title: "Important Mentions",
        videos: 4,
        pinned: true,
        videoItems: [
          {
            id: "mention-biology",
            title: "Top Biology One-Mark Questions",
            source: "Exam Radar",
            duration: "10:33",
            thumbnailLabel: "BIO",
            thumbnailClass: "from-lime-500 via-green-500 to-emerald-700",
          },
          {
            id: "mention-history",
            title: "Fast History Dates Revision",
            source: "Recall Daily",
            duration: "08:51",
            thumbnailLabel: "DATES",
            thumbnailClass: "from-amber-500 via-orange-500 to-red-700",
          },
          {
            id: "mention-math",
            title: "Most Repeated Algebra Questions",
            source: "Practice Point",
            duration: "19:25",
            thumbnailLabel: "ALG",
            thumbnailClass: "from-cyan-500 via-blue-500 to-indigo-700",
          },
          {
            id: "mention-grammar",
            title: "Grammar Corrections in 15 Minutes",
            source: "Language Lift",
            duration: "15:02",
            thumbnailLabel: "GRAM",
            thumbnailClass: "from-pink-500 via-rose-500 to-fuchsia-700",
          },
        ],
      },
      {
        id: "formula-recaps",
        title: "Formula Recaps",
        videos: 0,
        pinned: false,
        videoItems: [],
      },
    ],
  };
}
