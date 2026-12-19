# VividNex HRMS ko code se samjhein

## Pehle folders dekho

Frontend screen dikhata hai. Backend request validate karta hai aur MongoDB se data leta hai. Browser ko database password dene ki zaroorat nahi hai. React component ka state change hote hi screen dobara render ho sakti hai. Database mein change tab hota hai jab backend write successfully complete karta hai.

1. frontend/src/main.jsx se app start hoti hai. App.jsx mein login aur dashboard ke routes milenge.
2. pages/dashboard.jsx current user ka profile load karta hai. activeMenu batata hai kaunsa module dikhana hai.
3. components/dashboard/navigation.js se sidebar aur search dono ko role ke hisaab se menu milta hai.
4. services/api.js Axios client banata hai. Browser cookie saath bhejta hai. Token ko localStorage mein save nahi karna hai.
5. backend/server.js request ko module ke router tak pahunchata hai. authMiddleware.js pehle session verify karta hai.
6. Controller ya route handler input aur permission check karta hai. Mongoose model data ka structure aur indexes define karta hai.

## Ek document ka poora flow

Documents page par file select karne ke baad FormData banta hai. Frontend ka field name files hai. Backend documentRoutes.js mein upload middleware wahi field leta hai. Extension, MIME type, signature, size aur visibility check hote hain. Storage service random key banati hai. ManagedDocument mein title, category, owner, version aur key ki entry hoti hai. API output se key hata di jaati hai.

Agar doosra employee document ID jaan bhi le, download ke waqt backend phir se access check karta hai. Iska test qa/isolated.js mein hai. Synthetic E user file upload karta hai. Z user ke liye download ka expected status 403 hai.

## Leave balance ka example

Maan lo ek training policy mein 12 din hain. Approved leave 3 din aur pending request 2 din ki hai. Remaining 9 din aur available 7 din honge. Pending leave bhi reserve hoti hai. Actual policy dekhne ke liye leaveController.js mein getBalanceData padho. Company aur department holidays ke liye Holiday.js dekho. Example ke numbers company ka official rule nahi hain.

## Debug kaise karein

- Screen blank ho toh browser console aur network tab mein failed request dekho. Cookie, password aur employee details screenshot mein share mat karo.
- 401 aaye toh session dobara check karo. 403 ka matlab current account ko action ki permission nahi hai.
- 409 aaye toh latest record reload karo. Ho sakta hai doosre reviewer ne status change kar diya ho.
- Kisi calculation ko change karne se pehle backend/tests mein synthetic case likho. npm test backend directory se chalao.
- Naya module add karte waqt schema, backend access rule, API, React page, menu aur test ek saath check karo.

## Safe practice

Existing .env ko overwrite mat karo. qa/isolated.js khud temporary MongoDB start karta hai. Production Atlas se test nahi karna hai. Email preview memory mein banta hai aur discard ho jata hai. Real company account ko reset link nahi milega. Workflow approve karne se salary transfer ya candidate selection nahi hota.

## Naye workflows ko kaise samjhein

**Shift swap** mein pehle ek employee request bhejta hai. Doosra employee accept karta hai. Dono ke alawa ek authorized reviewer approval deta hai. Agar kisi ki attendance ya leave conflict kare to database transaction dono assignments ko pehle jaisa rakhta hai.

**Half-day leave** ke liye same working date select karo. Morning ya Afternoon choose karne par approved balance se 0.5 day deduct hota hai. Doosre half mein attendance record kar sakte ho. Carry aur encashment entries ke liye HR approval reference chahiye. Encashment entry se koi payment nahi hoti.

**Payroll** mein template select karne se selected employees ko same amounts milte hain. Approval se pehle har employee ka amount check karo. Approved claim ko unlocked payroll se link karne par reimbursement alag dikhta hai. Net salary aur reimbursement ko double count mat karo.

**Authenticator** optional hai. Training ke liye synthetic account use karo. Recovery codes kisi ko share mat karo. Setup key ya password ko screenshots, chat aur Git mein kabhi mat daalo.

## Naye features ka actual flow

Employee jab “My upcoming shifts” select karta hai, Assistant.jsx question ko /assistant par bhejta hai. Backend session se employee ID leta hai. Roster query sirf usi account ki current aur future shifts dikhati hai. AI band ho to structured rules ka label dikhta hai. AI on ho to bhi model ko sirf allowed topic words milte hain.

Expenses mein page par 25 claims dikhte hain. Agar filter se 251 claims milte hain to last page par ek claim rahega. CSV download mein saare authorized matches aate hain. Manager ko transfer ke baad purani team ke private receipts nahi milne chahiye.

Payroll journal ke amounts paise mein hain. Debit aur credit match hone chahiye. HR ko import se pehle accounts verify karne hain. Download karne se bank payment nahi hoti.

Settings ka configured status sirf configuration batata hai. Actual delivery aur SSO login ko alag se approved sandbox mein verify karo. [Setup guide](PROVIDERS.md) mein variable names diye hain.
