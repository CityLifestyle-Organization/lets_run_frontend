LET'S RUN - CONTACT BOOK

backend/   -> copy over the lets_run_backend project (same paths)
frontend/  -> copy over the lets run frontend (same paths, inside src/)

Changed old files : backend  app.js, package.json, services/runRegistration.service.js (3 lines)
                    frontend src/App.jsx, src/Components/Sidebar.jsx
New files         : everything else

After deploying, run ONCE to put everybody who already registered in the Contact Book:
    npm run contactbook:backfill
