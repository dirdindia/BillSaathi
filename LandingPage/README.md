# BillSaathi – Landing Page (React + Vite + Tailwind)

## Chalane ka tarika
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build -> dist/
```

## Folder structure
```
src/
├── main.jsx            # BrowserRouter yahan lagta hai
├── App.jsx             # Saare routes
├── index.css           # Tailwind + chhoti utility classes (btn, card, input)
├── data/siteData.js    # Naam, menu, features, pricing, FAQ (text yahin badlein)
├── components/         # Header, Footer, Layout, Reveal (scroll animation), ThemeToggle ...
└── pages/              # Home, Features, Industries, Pricing, About, Contact, NotFound
```

## Vercel par deploy
1. Code GitHub par push karein.
2. vercel.com -> Add New Project -> repo chunein.
3. Framework: Vite (apne aap detect hoga). Build: `npm run build`, Output: `dist`.
4. Deploy dabayein. `vercel.json` refresh par 404 aane se rokta hai.

## Badlav kaise karein
- Brand naam / menu / price: `src/data/siteData.js`
- Colours: `tailwind.config.js` mein `brand` aur `accent`
- Naya page: `src/pages/` mein file banayein, `App.jsx` mein Route aur `siteData.js` ke `menu` mein link jodein
