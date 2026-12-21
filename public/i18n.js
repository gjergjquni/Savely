/* ==========================================================
   i18n.js — English / Albanian (Shqip) language switch.
   Loaded as a normal (non-module) script in <head>, so it runs
   before the page is drawn and there is no flash of English.

   How it works:
   - The language is saved in localStorage ("savely:lang").
   - The page is written in English. When Albanian is chosen, a
     MutationObserver watches the DOM and translates every text
     node and the placeholder / aria-label / title / alt attributes,
     also for content that JavaScript or React adds later.
   - Exact sentences are looked up in a dictionary (DICT); sentences
     that contain numbers, amounts or names use regular expressions
     (PATTERNS).
   - Switching the language saves the choice and reloads the page.
   Topics: DOM, MutationObserver, regular expressions, Web Storage.
   ========================================================== */
(function () {
  'use strict';

  var KEY = 'savely:lang';
  var lang = 'en';
  try { if (localStorage.getItem(KEY) === 'sq') lang = 'sq'; } catch (e) { /* storage blocked */ }
  document.documentElement.lang = lang;

  /* ---------------------------------------------------------
     Dictionary: English text → Albanian text
     --------------------------------------------------------- */
  var DICT = {
    // ---- Shared: navigation, sidebar, topbar ----
    'Skip to main content': 'Kalo te përmbajtja kryesore',
    'Dashboard': 'Paneli',
    'Transactions': 'Transaksionet',
    'Budgets': 'Buxhetet',
    'Goals': 'Qëllimet',
    'Reports': 'Raportet',
    'Settings': 'Cilësimet',
    'New transaction': 'Transaksion i ri',
    'Tip: press': 'Këshillë: shtyp',
    'anywhere to add a transaction.': 'kudo për të shtuar një transaksion.',
    'Log out': 'Dil',
    'Main navigation': 'Navigimi kryesor',
    'Open menu': 'Hap menynë',
    'Close menu': 'Mbyll menynë',
    'Switch theme': 'Ndrysho temën',
    'Switch to dark theme': 'Kalo në temën e errët',
    'Switch to light theme': 'Kalo në temën e çelët',
    'Close': 'Mbyll',
    'Cancel': 'Anulo',
    'Save': 'Ruaj',
    'Save changes': 'Ruaj ndryshimet',
    'Edit': 'Ndrysho',
    'Delete': 'Fshi',
    'Remove': 'Hiq',
    'Undo': 'Kthe',
    'Open': 'Hap',
    'Manage': 'Menaxho',
    'See all': 'Shiko të gjitha',
    'Main': 'Kryesore',
    'Footer': 'Fundi i faqes',
    'Savely needs JavaScript to show your transactions.': 'Savely ka nevojë për JavaScript për të shfaqur transaksionet.',
    'Savely needs JavaScript to show your goals.': 'Savely ka nevojë për JavaScript për të shfaqur qëllimet.',
    'Today': 'Sot',
    'Yesterday': 'Dje',
    'Good night': 'Natën e mirë',
    'Good morning': 'Mirëmëngjes',
    'Good afternoon': 'Mirëdita',
    'Good evening': 'Mirëmbrëma',
    'Welcome back': 'Mirë se u ktheve',

    // ---- Page titles (browser tab) ----
    'Savely · Budget and savings tracker': 'Savely · Buxheti dhe kursimet',
    'Log in · Savely': 'Hyr · Savely',
    'Create account · Savely': 'Krijo llogari · Savely',
    'Dashboard · Savely': 'Paneli · Savely',
    'Transactions · Savely': 'Transaksionet · Savely',
    'Budgets · Savely': 'Buxhetet · Savely',
    'Savings goals · Savely': 'Qëllimet e kursimit · Savely',
    'Reports · Savely': 'Raportet · Savely',
    'Settings · Savely': 'Cilësimet · Savely',

    // ---- Landing page ----
    'Features': 'Veçoritë',
    'How it works': 'Si funksionon',
    'Calculator': 'Kalkulatori',
    'Questions': 'Pyetje',
    'Log in': 'Hyr',
    'Get started': 'Fillo',
    'Track your spending, keep to a budget,': 'Ndiq shpenzimet, qëndro brenda buxhetit,',
    'save for what you want.': 'kurse për atë që dëshiron.',
    'Create a free account': 'Krijo llogari falas',
    'Try the demo': 'Provo demon',
    'Scan to open Savely on your phone': 'Skano për ta hapur Savely në telefon',
    'QR code that opens savely-three.vercel.app': 'Kod QR që hap savely-three.vercel.app',
    'Preview of the Savely dashboard': 'Pamje e panelit të Savely',
    'savely · dashboard': 'savely · paneli',
    'Total balance': 'Bilanci total',
    'Income': 'Të ardhura',
    'Spent': 'Shpenzuar',
    'Savings rate': 'Norma e kursimit',
    'Balance over the last 6 months': 'Bilanci në 6 muajt e fundit',
    'Budgets this month': 'Buxhetet këtë muaj',
    'Everything you need to stay on top of your money': 'Gjithçka që të duhet për t’i mbajtur paratë nën kontroll',
    'Built for students and young professionals who want a clear picture without spreadsheets.': 'Ndërtuar për studentë dhe profesionistë të rinj që duan një pamje të qartë pa tabela Excel.',
    'Every transaction in one list': 'Çdo transaksion në një listë',
    'Add income and expenses in seconds, tag them, repeat rent and salary every month, and search or filter your whole history.': 'Shto të ardhura dhe shpenzime për pak sekonda, vendos etiketa, përsërit qiranë dhe rrogën çdo muaj, dhe kërko ose filtro gjithë historinë.',
    'Budgets that warn you early': 'Buxhete që të paralajmërojnë herët',
    'Set a limit per category. Savely shows what is left, a daily allowance and where you will end the month at your current pace.': 'Vendos një limit për çdo kategori. Savely tregon sa ka mbetur, sa mund të shpenzosh në ditë dhe ku do ta mbyllësh muajin me këtë ritëm.',
    'Goals with a plan': 'Qëllime me plan',
    'Pick a target and a date. Savely works out how much to save each month and celebrates when you get there.': 'Zgjidh një shumë dhe një datë. Savely llogarit sa duhet të kursesh çdo muaj dhe feston kur ia arrin.',
    'Reports you can read': 'Raporte që kuptohen',
    'See income against spending by month, your biggest expenses and a calendar of daily spending. Print it or export to CSV.': 'Shiko të ardhurat kundrejt shpenzimeve sipas muajve, shpenzimet më të mëdha dhe një kalendar të shpenzimeve ditore. Printoje ose eksportoje në CSV.',
    'Live exchange rates': 'Kurse këmbimi të përditësuara',
    'Convert between euros, dollars, pounds, francs and more with daily rates from the European Central Bank.': 'Konverto mes eurove, dollarëve, paundeve, frangave e të tjera me kurset ditore të Bankës Qendrore Evropiane.',
    'Private by design': 'Privatësi që në fillim',
    'Each person gets their own account, and everything is stored in your browser. Download a backup whenever you like.': 'Çdo person ka llogarinë e vet dhe gjithçka ruhet në shfletuesin tënd. Shkarko një kopje rezervë kur të duash.',
    'Three habits, five minutes a week': 'Tri zakone, pesë minuta në javë',
    'You do not need to be good with numbers. Savely does the maths.': 'Nuk duhet të jesh i mirë me numrat. Savely i bën llogaritë.',
    'Write it down': 'Shënoje',
    'Add what you earn and spend. Press': 'Shto çfarë fiton dhe çfarë shpenzon. Shtyp',
    'anywhere in the app for a new transaction.': 'kudo në aplikacion për një transaksion të ri.',
    'Give it a limit': 'Vendos një limit',
    'Choose monthly budgets, or let Savely suggest them from your last three months.': 'Zgjidh buxhetet mujore, ose lëre Savely t’i sugjerojë nga tre muajt e fundit.',
    'Pay yourself first': 'Paguaj veten së pari',
    'Move money into your goals at the start of the month and watch them fill up.': 'Kalo para te qëllimet në fillim të muajit dhe shiko si mbushen.',
    'How much could you save?': 'Sa mund të kursesh?',
    'Move the sliders. Interest is added monthly.': 'Lëviz rrëshqitësit. Interesi shtohet çdo muaj.',
    'Saved every month': 'Kursim çdo muaj',
    'For': 'Për',
    'Yearly interest': 'Interesi vjetor',
    'You would have': 'Do të kishe',
    'You put in': 'Ti vendos',
    'Interest earned': 'Interesi i fituar',
    'What you put in': 'Çfarë vendos ti',
    'Interest': 'Interesi',
    'Savings growth by year': 'Rritja e kursimeve sipas viteve',
    'Something else on your mind? Write to': 'Ke ndonjë pyetje tjetër? Shkruaj te',
    'Is Savely free?': 'A është Savely falas?',
    'Yes. Every feature is free to use, with no adverts and no premium plan.': 'Po. Çdo veçori është falas, pa reklama dhe pa plan me pagesë.',
    'Where is my data stored?': 'Ku ruhen të dhënat e mia?',
    'In your browser\u2019s local storage on this device. Nothing is sent to a server, so nobody else can see it. Use': 'Në hapësirën lokale të shfletuesit në këtë pajisje. Asgjë nuk dërgohet në server, kështu që askush tjetër nuk i sheh. Përdor',
    'In your browser\'s local storage on this device. Nothing is sent to a server, so nobody else can see it. Use': 'Në hapësirën lokale të shfletuesit në këtë pajisje. Asgjë nuk dërgohet në server, kështu që askush tjetër nuk i sheh. Përdor',
    'Settings → Download backup': 'Cilësimet → Shkarko kopjen rezervë',
    'to keep a copy or to move to another computer.': 'për të mbajtur një kopje ose për t’i kaluar në një kompjuter tjetër.',
    'Can more than one person use it?': 'A mund ta përdorë më shumë se një person?',
    'Yes. Every person creates their own account with an email and password, and each account has its own transactions, budgets and goals.': 'Po. Çdo person krijon llogarinë e vet me email dhe fjalëkalim, dhe çdo llogari ka transaksionet, buxhetet dhe qëllimet e veta.',
    'Do I have to connect my bank?': 'A duhet ta lidh bankën time?',
    'No. You add transactions yourself, or import a CSV file exported from your bank.': 'Jo. Transaksionet i shton vetë, ose importon një skedar CSV të eksportuar nga banka.',
    'Which currencies are supported?': 'Cilat monedha mbështeten?',
    'Euro, US dollar, British pound, Swiss franc, Albanian lek, Macedonian denar and Turkish lira for your account, plus more in the converter.': 'Euro, dollari amerikan, paundi britanik, franga zvicerane, leku shqiptar, denari maqedonas dhe lira turke për llogarinë tënde, plus të tjera te konvertuesi.',
    'Your next euro already has a plan.': 'Euroja jote e radhës tashmë ka një plan.',
    'Track expenses, manage your budget and save.': 'Ndiq shpenzimet, menaxho buxhetin dhe kurse.',
    'Product': 'Produkti',
    'Savings calculator': 'Kalkulatori i kursimeve',
    'Create account': 'Krijo llogari',
    'Contact': 'Kontakti',
    'Prishtina, Kosovo': 'Prishtinë, Kosovë',
    'Savely. A student project for the course Programming in the World Wide Web.': 'Savely. Projekt studentor për lëndën Programimi në World Wide Web.',
    'Back to top ↑': 'Kthehu lart ↑',
    '+ €1,450 Salary': '+ €1,450 Rroga',
    '− €42.30 Groceries': '− €42.30 Ushqime',
    '− €3.50 Coffee': '− €3.50 Kafe',
    'New laptop': 'Laptop i ri',

    'Home': 'Kreu',
    'Savely logo': 'Logoja e Savely',
    'Search features': 'Kërko veçoritë',
    'Search features, e.g. budget': 'Kërko veçoritë, p.sh. buxhet',
    'Filter features': 'Filtro veçoritë',
    'Tracking': 'Ndjekja',
    'Planning': 'Planifikimi',
    'Extras': 'Të tjera',
    'No feature matches your search.': 'Asnjë veçori nuk përputhet me kërkimin.',
    'Clear search': 'Pastro kërkimin',

    // ---- Login / register ----
    'You are already logged in as': 'Je kyçur tashmë si',
    'Open dashboard': 'Hap panelin',
    'Account created · Savely': 'Llogaria u krijua · Savely',
    'Your account is ready': 'Llogaria jote është gati',
    'This is a local demo: there is no server. Your account and your data are saved only in this browser (localStorage).': 'Ky është një demo lokal: nuk ka server. Llogaria dhe të dhënat ruhen vetëm në këtë shfletues (localStorage).',
    'Your password is not stored as plain text. It is hashed with SHA-256 and a salt.': 'Fjalëkalimi nuk ruhet si tekst i thjeshtë. Ruhet i koduar me SHA-256 dhe salt.',
    'Another browser or computer will not see this account. Use Settings → Download backup to move your data.': 'Një shfletues ose kompjuter tjetër nuk e sheh këtë llogari. Përdor Cilësimet → Shkarko kopjen rezervë për t’i kaluar të dhënat.',
    'Know where every euro goes.': 'Dije ku shkon çdo euro.',
    'Track spending, set monthly budgets and watch your savings goals fill up, all in one calm place.': 'Ndiq shpenzimet, vendos buxhete mujore dhe shiko si mbushen qëllimet e kursimit, të gjitha në një vend të qetë.',
    'December statement': 'Pasqyra e dhjetorit',
    'Example of a Savely statement': 'Shembull i një pasqyre në Savely',
    '01 Dec · Salary': '01 dhj · Rroga',
    '02 Dec · Rent': '02 dhj · Qiraja',
    '06 Dec · Groceries': '06 dhj · Ushqime',
    '28 Dec · To savings': '28 dhj · Te kursimet',
    'Kept this month': 'Mbetur këtë muaj',
    'Log in to see your balance, budgets and goals.': 'Hyr për të parë bilancin, buxhetet dhe qëllimet.',
    'Email': 'Email',
    'Password': 'Fjalëkalimi',
    'Keep me logged in': 'Më mbaj të kyçur',
    'Remember me': 'Më mbaj mend',
    'or': 'ose',
    'Explore the demo account': 'Shiko llogarinë demo',
    'New to Savely?': 'I ri në Savely?',
    'Create an account': 'Krijo një llogari',
    'Show password': 'Shfaq fjalëkalimin',
    'Hide password': 'Fshih fjalëkalimin',
    'you@example.com': 'ti@shembull.com',
    'Create your account': 'Krijo llogarinë tënde',
    'It takes a minute. Your data stays in this browser.': 'Zgjat një minutë. Të dhënat mbeten në këtë shfletues.',
    'Full name': 'Emri i plotë',
    'At least 8 characters, with a letter and a number': 'Të paktën 8 karaktere, me një shkronjë dhe një numër',
    'Repeat password': 'Përsërit fjalëkalimin',
    'Currency': 'Monedha',
    'Euro (€)': 'Euro (€)',
    'US dollar ($)': 'Dollar amerikan ($)',
    'British pound (£)': 'Paund britanik (£)',
    'Swiss franc': 'Frangë zvicerane',
    'Albanian lek': 'Lek shqiptar',
    'Macedonian denar': 'Denar maqedonas',
    'Turkish lira': 'Lirë turke',
    'Swiss franc (CHF)': 'Frangë zvicerane (CHF)',
    'Albanian lek (L)': 'Lek shqiptar (L)',
    'Macedonian denar (ден)': 'Denar maqedonas (ден)',
    'Turkish lira (₺)': 'Lirë turke (₺)',
    'Money you have now': 'Paratë që ke tani',
    'Fill my account with sample data to explore': 'Mbush llogarinë me të dhëna shembull për ta eksploruar',
    'I understand my data is stored only on this device': 'E kuptoj që të dhënat ruhen vetëm në këtë pajisje',
    'Already have an account?': 'Ke tashmë një llogari?',
    'e.g. Arta Krasniqi': 'p.sh. Arta Krasniqi',
    'Password strength': 'Forca e fjalëkalimit',
    'Too weak': 'Shumë i dobët',
    'Weak': 'I dobët',
    'Okay': 'Në rregull',
    'Strong': 'I fortë',
    'Very strong': 'Shumë i fortë',
    'Enter your name.': 'Shkruaj emrin.',
    'Enter your email.': 'Shkruaj email-in.',
    'Enter your password.': 'Shkruaj fjalëkalimin.',
    'This email does not look right.': 'Ky email nuk duket i saktë.',
    'Enter a valid email, like name@example.com.': 'Shkruaj një email të vlefshëm, si emri@shembull.com.',
    'Enter a valid email address.': 'Shkruaj një adresë email të vlefshme.',
    'Use 2–40 letters (spaces and hyphens are fine).': 'Përdor 2–40 shkronja (hapësirat dhe vizat lejohen).',
    'Use 2–40 letters.': 'Përdor 2–40 shkronja.',
    'Use at least 8 characters with a letter and a number.': 'Përdor të paktën 8 karaktere me një shkronjë dhe një numër.',
    'Repeat your password.': 'Përsërit fjalëkalimin.',
    'The passwords do not match.': 'Fjalëkalimet nuk përputhen.',
    'Passwords do not match.': 'Fjalëkalimet nuk përputhen.',
    'Please tick this box to continue.': 'Shëno këtë kuti për të vazhduar.',
    'No account found with this email.': 'Nuk u gjet asnjë llogari me këtë email.',
    'Wrong password. Try again.': 'Fjalëkalim i gabuar. Provo përsëri.',
    'An account with this email already exists.': 'Ekziston tashmë një llogari me këtë email.',
    'Another account already uses this email.': 'Një llogari tjetër e përdor tashmë këtë email.',
    'Something went wrong. Please try again.': 'Diçka shkoi keq. Provo përsëri.',
    'Something went wrong. Try again.': 'Diçka shkoi keq. Provo përsëri.',
    'Your account could not be created. Please try again.': 'Llogaria nuk u krijua dot. Provo përsëri.',
    'Your current password is not correct.': 'Fjalëkalimi aktual nuk është i saktë.',
    'Open my dashboard': 'Hap panelin tim',

    // ---- Dashboard ----
    'Your money at a glance': 'Paratë e tua me një shikim',
    'Income this month': 'Të ardhura këtë muaj',
    'Spent this month': 'Shpenzuar këtë muaj',
    'Saved this month': 'Kursyer këtë muaj',
    'Compared with the same days last month': 'Krahasuar me të njëjtat ditë të muajit të kaluar',
    'Balance chart': 'Grafiku i bilancit',
    'Balance': 'Bilanci',
    'Income and spending by month': 'Të ardhurat dhe shpenzimet sipas muajve',
    'Income and expenses by month': 'Të ardhurat dhe shpenzimet sipas muajve',
    'Recent transactions': 'Transaksionet e fundit',
    'Savings goals': 'Qëllimet e kursimit',
    'Where your money went': 'Ku shkuan paratë e tua',
    'Currency converter': 'Konvertuesi i monedhave',
    'Amount': 'Shuma',
    'From': 'Nga',
    'To': 'Në',
    'Refresh rates': 'Rifresko kurset',
    'Swap currencies': 'Ndërro monedhat',
    'Loading exchange rates…': 'Duke ngarkuar kurset e këmbimit…',
    'Offline: using approximate rates.': 'Pa internet: po përdoren kurse të përafërta.',
    'No transactions yet.': 'Ende pa transaksione.',
    'Add your first one': 'Shto të parin',
    'No budgets yet.': 'Ende pa buxhete.',
    'Set one up': 'Krijo një',
    'No active goals.': 'Asnjë qëllim aktiv.',
    'Create one': 'Krijo një',
    'Add your income and expenses to see insights about your spending.': 'Shto të ardhurat dhe shpenzimet për të parë vërejtje mbi shpenzimet.',
    'Nothing spent yet in this period.': 'Ende asnjë shpenzim në këtë periudhë.',
    'Nothing spent in this period.': 'Asnjë shpenzim në këtë periudhë.',
    'No data for this period yet.': 'Ende pa të dhëna për këtë periudhë.',
    'No expenses in this period.': 'Asnjë shpenzim në këtë periudhë.',
    'EUR · Euro': 'EUR · Euro',
    'USD · US dollar': 'USD · Dollar amerikan',
    'GBP · British pound': 'GBP · Paund britanik',
    'CHF · Swiss franc': 'CHF · Frangë zvicerane',
    'TRY · Turkish lira': 'TRY · Lirë turke',
    'ALL · Albanian lek': 'ALL · Lek shqiptar',
    'MKD · Macedonian denar': 'MKD · Denar maqedonas',
    'JPY · Japanese yen': 'JPY · Jen japonez',
    'CAD · Canadian dollar': 'CAD · Dollar kanadez',
    'SEK · Swedish krona': 'SEK · Koronë suedeze',
    'NOK · Norwegian krone': 'NOK · Koronë norvegjeze',
    'PLN · Polish złoty': 'PLN · Zlot polak',

    // ---- Transaction dialog ----
    'Type': 'Lloji',
    'Expense': 'Shpenzim',
    'Date': 'Data',
    'Category': 'Kategoria',
    'Paid with': 'Paguar me',
    'Card': 'Kartë',
    'Cash': 'Para në dorë',
    'Bank transfer': 'Transfertë bankare',
    'Other': 'Tjetër',
    'Description': 'Përshkrimi',
    'Tags': 'Etiketat',
    '(optional, separated by commas)': '(opsionale, të ndara me presje)',
    'Repeat every month (rent, salary, subscriptions)': 'Përsërite çdo muaj (qiraja, rroga, abonimet)',
    'Add transaction': 'Shto transaksionin',
    'Edit transaction': 'Ndrysho transaksionin',
    'e.g. Weekly groceries': 'p.sh. Ushqimet e javës',
    'e.g. university, friends': 'p.sh. universiteti, shokët',
    'Enter an amount.': 'Shkruaj një shumë.',
    'Use a number like 12.50': 'Përdor një numër si 12.50',
    'Amount must be more than zero.': 'Shuma duhet të jetë më e madhe se zero.',
    'Pick a date.': 'Zgjidh një datë.',
    'Keep the description under 80 characters.': 'Përshkrimi duhet të jetë nën 80 karaktere.',
    'Transaction added': 'Transaksioni u shtua',
    'Transaction updated': 'Transaksioni u përditësua',
    'Transaction deleted': 'Transaksioni u fshi',
    'Added': 'U shtua',

    // ---- Transactions page ----
    'transactions recorded.': 'transaksione të regjistruara.',
    'Import': 'Importo',
    'Export CSV': 'Eksporto CSV',
    'Import a CSV file': 'Importo një skedar CSV',
    'Search': 'Kërko',
    'All': 'Të gjitha',
    'Expenses': 'Shpenzime',
    'All categories': 'Të gjitha kategoritë',
    'Any': 'Çdo',
    'Clear': 'Pastro',
    'shown': 'të shfaqura',
    'Net': 'Neto',
    'selected': 'të zgjedhura',
    'Delete selected': 'Fshi të zgjedhurat',
    'Transactions matching the filters': 'Transaksionet që përputhen me filtrat',
    'Actions': 'Veprime',
    'Total of': 'Gjithsej',
    'Rows': 'Rreshta',
    'Filter transactions': 'Filtro transaksionet',
    'Description, category or tag': 'Përshkrim, kategori ose etiketë',
    'Select all on this page': 'Zgjidh të gjitha në këtë faqe',
    'Repeats monthly': 'Përsëritet çdo muaj',
    'Created from a monthly repeat': 'Krijuar nga një përsëritje mujore',
    'recurring': 'përsëritës',
    'Pages': 'Faqet',
    'Previous page': 'Faqja e mëparshme',
    'Next page': 'Faqja tjetër',
    'No transactions match these filters': 'Asnjë transaksion nuk përputhet me këta filtra',
    'Try clearing a filter or searching for something else.': 'Provo të pastrosh një filtër ose kërko diçka tjetër.',
    'Clear filters': 'Pastro filtrat',
    'No transactions yet': 'Ende pa transaksione',
    'Add an expense or your salary to get started.': 'Shto një shpenzim ose rrogën për të filluar.',
    'Add a transaction': 'Shto një transaksion',
    'They will be removed from your history and from every report.': 'Do të hiqen nga historiku dhe nga çdo raport.',
    'No valid rows were found in this file.': 'Në këtë skedar nuk u gjet asnjë rresht i vlefshëm.',
    'The file needs at least "Date" and "Amount" columns.': 'Skedari duhet të ketë të paktën kolonat "Date" dhe "Amount".',

    // ---- Budgets ----
    'Month': 'Muaji',
    'Set budgets': 'Vendos buxhetet',
    'Left': 'Mbetur',
    'Over by': 'Tejkaluar me',
    'Used': 'Përdorur',
    'You can spend': 'Mund të shpenzosh',
    'a day': 'në ditë',
    'past month': 'muaj i kaluar',
    'No budgets set for this month': 'Asnjë buxhet për këtë muaj',
    'Press “Set budgets” to add your first limits.': 'Shtyp “Vendos buxhetet” për të shtuar limitet e para.',
    'No budgets yet. Press “Set budgets” to choose monthly limits.': 'Ende pa buxhete. Shtyp “Vendos buxhetet” për të zgjedhur limitet mujore.',
    '50/30/20 planner': 'Planifikuesi 50/30/20',
    'A simple rule: half of your income for needs, 30% for wants and 20% for savings.': 'Një rregull i thjeshtë: gjysma e të ardhurave për nevojat, 30% për dëshirat dhe 20% për kursime.',
    'Monthly income': 'Të ardhurat mujore',
    'Category budgets': 'Buxhetet sipas kategorive',
    'Close to limit': 'Afër limitit',
    'On track': 'Në rregull',
    'Over budget': 'Mbi buxhet',
    'Spending without a budget': 'Shpenzime pa buxhet',
    'Add a limit to keep these in check.': 'Shto një limit për t’i mbajtur nën kontroll.',
    'All your spending this month has a budget.': 'Të gjitha shpenzimet e këtij muaji kanë buxhet.',
    'Monthly budgets': 'Buxhetet mujore',
    'Leave a field empty for no limit. The hint shows your average spending over the last 3 months.': 'Lëre fushën bosh për pa limit. Shënimi tregon shpenzimin mesatar të 3 muajve të fundit.',
    'Suggest from my spending': 'Sugjero nga shpenzimet e mia',
    'Save budgets': 'Ruaj buxhetet',
    'Share of total budget used': 'Pjesa e përdorur e buxhetit total',
    'No limit': 'Pa limit',
    'Budgets saved': 'Buxhetet u ruajtën',

    // ---- Goals ----
    'Active': 'Aktive',
    'Reached': 'Të arritura',
    'Sort goals': 'Rendit qëllimet',
    'Nearest date first': 'Data më e afërt së pari',
    'Most progress first': 'Përparimi më i madh së pari',
    'Biggest target first': 'Shuma më e madhe së pari',
    'New goal': 'Qëllim i ri',
    'Create a goal': 'Krijo një qëllim',
    'Put money aside for the things that matter.': 'Lër para mënjanë për gjërat që kanë rëndësi.',
    'Saved': 'Kursyer',
    'Target': 'Synimi',
    'Add money': 'Shto para',
    'Withdraw': 'Tërhiq',
    'No target date': 'Pa datë synimi',
    'To stay on schedule, save': 'Për të qëndruar në plan, kurse',
    'per month': 'në muaj',
    'All goals': 'Të gjitha qëllimet',
    'Total progress': 'Përparimi total',
    'Show goals': 'Shfaq qëllimet',
    'No goals reached yet': 'Ende asnjë qëllim i arritur',
    'No goals here yet': 'Ende asnjë qëllim këtu',
    'Keep going. Your first finished goal will show up here.': 'Vazhdo kështu. Qëllimi yt i parë i arritur do të shfaqet këtu.',
    'Create a goal for something you want, and Savely will tell you how much to save each month.': 'Krijo një qëllim për diçka që dëshiron, dhe Savely do të të tregojë sa të kursesh çdo muaj.',
    'The target date has passed. Pick a new date or keep saving.': 'Data e synimit ka kaluar. Zgjidh një datë të re ose vazhdo të kursesh.',
    'New savings goal': 'Qëllim i ri kursimi',
    'Edit goal': 'Ndrysho qëllimin',
    'Holiday': 'Pushime',
    'Driving licence': 'Patentë shoferi',
    'Quick ideas': 'Ide të shpejta',
    'Goal name': 'Emri i qëllimit',
    'e.g. New phone': 'p.sh. Telefon i ri',
    'Target amount': 'Shuma e synuar',
    'Already saved': 'Kursyer tashmë',
    'Target date (optional)': 'Data e synimit (opsionale)',
    'Colour': 'Ngjyra',
    'Create goal': 'Krijo qëllimin',
    'That is about': 'Kjo është rreth',
    'a month.': 'në muaj.',
    'Record it as a transaction so my balance stays correct': 'Regjistroje si transaksion që bilanci të mbetet i saktë',
    'Enter an amount like 25.': 'Shkruaj një shumë si 25.',
    'Give your goal a name.': 'Jepi një emër qëllimit.',
    'Enter a target like 500.': 'Shkruaj një synim si 500.',
    'Enter a number like 50.': 'Shkruaj një numër si 50.',
    'Choose a date in the future.': 'Zgjidh një datë në të ardhmen.',
    'Goal updated': 'Qëllimi u përditësua',
    'Goal deleted': 'Qëllimi u fshi',
    'The goal is removed. Transactions you recorded for it stay in your history.': 'Qëllimi hiqet. Transaksionet që ke regjistruar për të mbeten në historik.',
    'Emergency fund': 'Fondi emergjent',
    'Summer trip to the coast': 'Udhëtim veror në bregdet',

    // ---- Reports ----
    'Period': 'Periudha',
    'Last 3 months': '3 muajt e fundit',
    'Last 6 months': '6 muajt e fundit',
    'Last 12 months': '12 muajt e fundit',
    'This year': 'Ky vit',
    'Print': 'Printo',
    'Average spent / month': 'Shpenzimi mesatar / muaj',
    'Income and spending': 'Të ardhurat dhe shpenzimet',
    'Spending by category': 'Shpenzimet sipas kategorive',
    'Total spent': 'Shpenzuar gjithsej',
    'Daily spending': 'Shpenzimet ditore',
    'Less': 'Më pak',
    'More': 'Më shumë',
    'Biggest expenses': 'Shpenzimet më të mëdha',
    'Monthly summary': 'Përmbledhja mujore',
    'Rate': 'Norma',
    'Total': 'Gjithsej',
    'No spending recorded this month.': 'Asnjë shpenzim i regjistruar këtë muaj.',

    // ---- Settings ----
    'Your profile, preferences and data.': 'Profili, preferencat dhe të dhënat e tua.',
    'Settings sections': 'Seksionet e cilësimeve',
    'Profile': 'Profili',
    'Preferences': 'Preferencat',
    'Categories': 'Kategoritë',
    'Your data': 'Të dhënat e tua',
    'Upload photo': 'Ngarko foto',
    'Save profile': 'Ruaj profilin',
    'Amounts are shown in this currency. They are not converted.': 'Shumat shfaqen në këtë monedhë. Nuk konvertohen.',
    'Starting balance': 'Bilanci fillestar',
    'Money you had before your first transaction.': 'Paratë që kishe para transaksionit të parë.',
    'Monthly savings target:': 'Synimi mujor i kursimit:',
    'of income': 'e të ardhurave',
    'Theme': 'Tema',
    'System': 'Sistemi',
    'Light': 'E çelët',
    'Dark': 'E errët',
    'Save preferences': 'Ruaj preferencat',
    'Your categories': 'Kategoritë e tua',
    'Category type': 'Lloji i kategorisë',
    'Name': 'Emri',
    'New category': 'Kategori e re',
    'Add': 'Shto',
    'e.g. Pets': 'p.sh. Kafshët',
    'Built-in category': 'Kategori e paracaktuar',
    'Change password': 'Ndrysho fjalëkalimin',
    'Current password': 'Fjalëkalimi aktual',
    'New password': 'Fjalëkalimi i ri',
    'Repeat new password': 'Përsërit fjalëkalimin e ri',
    'Update password': 'Përditëso fjalëkalimin',
    'Everything is saved in this browser only. Download a backup to move it to another computer.': 'Gjithçka ruhet vetëm në këtë shfletues. Shkarko një kopje rezervë për ta kaluar në një kompjuter tjetër.',
    'Download backup': 'Shkarko kopjen rezervë',
    'Restore backup': 'Rikthe kopjen rezervë',
    'Load sample data': 'Ngarko të dhëna shembull',
    'Danger zone': 'Zona e rrezikut',
    'Clearing data removes every transaction, budget and goal. Deleting your account also removes your profile. This cannot be undone.': 'Pastrimi i të dhënave fshin çdo transaksion, buxhet dhe qëllim. Fshirja e llogarisë fshin edhe profilin. Kjo nuk mund të kthehet.',
    'Clear all data': 'Pastro të gjitha të dhënat',
    'Delete account': 'Fshi llogarinë',
    'Profile saved': 'Profili u ruajt',
    'Preferences saved': 'Preferencat u ruajtën',
    'Photo updated': 'Fotoja u përditësua',
    'Photo removed': 'Fotoja u hoq',
    'This image could not be read.': 'Kjo foto nuk u lexua dot.',
    'Please choose an image file.': 'Zgjidh një skedar fotoje.',
    'Choose an image smaller than 5 MB.': 'Zgjidh një foto më të vogël se 5 MB.',
    'A name needs at least 2 characters.': 'Emri duhet të ketë të paktën 2 karaktere.',
    'Category updated': 'Kategoria u përditësua',
    'Category deleted': 'Kategoria u fshi',
    'This category has no transactions.': 'Kjo kategori nuk ka transaksione.',
    'Enter a name with at least 2 characters.': 'Shkruaj një emër me të paktën 2 karaktere.',
    'You already have this category.': 'Këtë kategori e ke tashmë.',
    'Enter your current password.': 'Shkruaj fjalëkalimin aktual.',
    'At least 8 characters with a letter and a number.': 'Të paktën 8 karaktere me një shkronjë dhe një numër.',
    'Password changed': 'Fjalëkalimi u ndryshua',
    'Backup downloaded': 'Kopja rezervë u shkarkua',
    'Restore this backup?': 'Ta rikthej këtë kopje rezervë?',
    'Your current data will be replaced by the backup.': 'Të dhënat aktuale do të zëvendësohen nga kopja rezervë.',
    'Restore': 'Rikthe',
    'Backup restored': 'Kopja rezervë u rikthye',
    'This file is not valid JSON.': 'Ky skedar nuk është JSON i vlefshëm.',
    'This file is not a Savely backup.': 'Ky skedar nuk është kopje rezervë e Savely.',
    'Load sample data?': 'Të ngarkohen të dhënat shembull?',
    'Six months of example transactions, budgets and goals will replace your current data.': 'Gjashtë muaj me transaksione, buxhete dhe qëllime shembull do të zëvendësojnë të dhënat aktuale.',
    'Sample data loaded': 'Të dhënat shembull u ngarkuan',
    'Clear all data?': 'Të pastrohen të gjitha të dhënat?',
    'Every transaction, budget, goal and custom category will be removed.': 'Çdo transaksion, buxhet, qëllim dhe kategori e krijuar do të fshihet.',
    'Clear data': 'Pastro të dhënat',
    'All data cleared': 'Të gjitha të dhënat u pastruan',
    'Delete your account?': 'Ta fshij llogarinë tënde?',
    'Your browser storage is full. Export your data and remove old items.': 'Hapësira e shfletuesit është plot. Eksporto të dhënat dhe fshi gjërat e vjetra.',

    // ---- Default categories (built-in names) ----
    'Housing': 'Banimi',
    'Groceries': 'Ushqime',
    'Transport': 'Transporti',
    'Eating out': 'Ngrënie jashtë',
    'Bills & utilities': 'Faturat',
    'Entertainment': 'Argëtim',
    'Health': 'Shëndeti',
    'Shopping': 'Blerje',
    'Subscriptions': 'Abonime',
    'Education': 'Arsimi',
    'Savings transfer': 'Transfertë në kursime',
    'Salary': 'Rroga',
    'Freelance': 'Punë e lirë',
    'Gifts': 'Dhurata',
    'Investments': 'Investime',
    'Other income': 'Të ardhura të tjera',

    // ---- Demo account sample descriptions ----
    'Monthly salary': 'Rroga mujore',
    'Apartment rent': 'Qiraja e banesës',
    'Music streaming': 'Muzikë online',
    'Video streaming': 'Video online',
    'Electricity bill': 'Fatura e rrymës',
    'Internet & phone': 'Interneti dhe telefoni',
    'Monthly bus pass': 'Bileta mujore e autobusit',
    'Logo design for a café': 'Dizajn logoje për një kafene',
    'Website fixes': 'Rregullime në faqe interneti',
    'Translation work': 'Punë përkthimi',
    'Social media graphics': 'Grafika për rrjete sociale',
    'Supermarket': 'Supermarket',
    'Green market': 'Tregu i gjelbër',
    'Bakery & dairy': 'Furra dhe bulmet',
    'Weekly shop': 'Blerjet e javës',
    'Coffee with friends': 'Kafe me shokët',
    'Lunch near campus': 'Drekë afër kampusit',
    'Pizza night': 'Mbrëmje me pica',
    'Macchiato & pastry': 'Makiato dhe pastë',
    'Dinner out': 'Darkë jashtë',
    'Cinema tickets': 'Bileta kinemaje',
    'Concert ticket': 'Biletë koncerti',
    'Board game café': 'Kafene me lojëra tavoline',
    'Football match': 'Ndeshje futbolli',
    'Winter jacket': 'Xhaketë dimri',
    'Running shoes': 'Atlete vrapimi',
    'Home supplies': 'Gjëra për shtëpinë',
    'Headphones': 'Kufje',
    'Pharmacy': 'Farmacia',
    'Dentist check-up': 'Vizitë te dentisti',
    'Gym day pass': 'Biletë ditore palestre',
    'Taxi home': 'Taksi për në shtëpi',
    'Fuel': 'Karburant',
    'Bus ticket to Prizren': 'Biletë autobusi për në Prizren',
    'Online course': 'Kurs online',
    'Textbook': 'Libër shkollor',
    'Printing & copies': 'Printime dhe kopje',
    'Coffee': 'Kafe',
    'Rent': 'Qiraja',
    'Bus ticket': 'Biletë autobusi'
  };

  /* Short week-day letters in the reports calendar (Monday first) */
  var CAL = { 0: 'H', 1: 'M', 2: 'M', 3: 'E', 4: 'P', 5: 'S', 6: 'D' };

  /* Translates a piece that may itself be a known phrase. */
  function word(s) { return DICT[s] !== undefined ? DICT[s] : s; }
  /* "2 muaj" / "1 muaj" — Albanian plural helper */
  function pl(n, one, many) { return Number(String(n).replace(/[^\d.-]/g, '')) === 1 ? one : many; }

  /* ---------------------------------------------------------
     Patterns: sentences with numbers, amounts or names
     ($1, $2 … are the parts in brackets)
     --------------------------------------------------------- */
  var M = '([−+-]?[^\\s]*\\d[^\\s]*)';            // an amount or number, e.g. €1,234.50
  var PATTERNS = [
    [/^Select (.+)$/, function (m, a) { return 'Zgjidh ' + word(a); }],
    [/^Edit (.+)$/, function (m, a) { return 'Ndrysho ' + word(a); }],
    [/^Delete “(.+)”\?$/, function (m, a) { return 'Ta fshij “' + word(a) + '”?'; }],
    [/^Delete (\d+) transactions?\?$/, function (m, n) { return 'Të fshihen ' + n + ' ' + pl(n, 'transaksion', 'transaksione') + '?'; }],
    [/^Delete (.+)$/, function (m, a) { return 'Fshi ' + word(a); }],
    [/^Colour of (.+)$/, function (m, a) { return 'Ngjyra: ' + word(a); }],
    [/^Showing (\d+)–(\d+) of (\d+)$/, 'Po shfaqen $1–$2 nga $3'],
    [/^(\d+)% saved$/, '$1% e kursyer'],
    [/^Target date (.+)$/, 'Data e synimit: $1'],
    [/^Goal reached(?: on (.+))?$/, function (m, d) { return 'Qëllimi u arrit' + (d ? ' më ' + d : ''); }],
    [/^Saved across (\d+) goals?$/, function (m, n) { return 'Kursyer në ' + n + ' ' + pl(n, 'qëllim', 'qëllime'); }],
    [/^(\d+)% of (.+) · (\d+) reached$/, '$1% nga $2 · $3 të arritura'],
    [/^(\d+) active, (\d+) reached\.$/, '$1 aktive, $2 të arritura.'],
    [/^a month for (\d+) months? to make it\.$/, function (m, n) { return 'në muaj për ' + n + ' ' + pl(n, 'muaj', 'muaj') + ' që ta arrish.'; }],
    [/^Add money to “(.+)”$/, function (m, a) { return 'Shto para te “' + word(a) + '”'; }],
    [/^Withdraw from “(.+)”$/, function (m, a) { return 'Tërhiq nga “' + word(a) + '”'; }],
    [/^Saved for “(.+)”$/, function (m, a) { return 'Kursyer për “' + word(a) + '”'; }],
    [/^Withdrawn from “(.+)”$/, function (m, a) { return 'Tërhequr nga “' + word(a) + '”'; }],
    [/^Goal “(.+)” created$/, function (m, a) { return 'Qëllimi “' + a + '” u krijua'; }],
    [/^You reached “(.+)”!$/, function (m, a) { return 'E arrite “' + word(a) + '”!'; }],
    [/^Category “(.+)” added$/, 'Kategoria “$1” u shtua'],
    [/^(\d+) transactions? will move to “(.+)”\.$/, function (m, n, c) { return n + ' ' + pl(n, 'transaksion', 'transaksione') + ' do të kalojnë te “' + word(c) + '”.'; }],
    [/^The account (.+) and all of its data will be removed from this browser\.$/, 'Llogaria $1 dhe të gjitha të dhënat e saj do të fshihen nga ky shfletues.'],
    [/^You can withdraw up to (.+)\.$/, 'Mund të tërheqësh deri në $1.'],
    [new RegExp('^' + M + ' left to reach ' + M + '\\.$'), '$1 mbeten për të arritur $2.'],
    [new RegExp('^' + M + ' saved in this goal\\.$'), '$1 të kursyera në këtë qëllim.'],
    [/^Other \((\d+)\)$/, 'Tjetër ($1)'],
    [/^Exported (\d+) transactions$/, 'U eksportuan $1 transaksione'],
    [/^Imported (\d+) transactions(?:, skipped (\d+) invalid rows)?$/, function (m, n, s) { return 'U importuan ' + n + ' transaksione' + (s ? ', u anashkaluan ' + s + ' rreshta të pavlefshëm' : ''); }],
    [/^(\d+) transactions recorded\.$/, '$1 transaksione të regjistruara.'],
    [/^(\d+) shown$/, '$1 të shfaqura'],
    [/^(\d+) selected$/, '$1 të zgjedhura'],
    [/^Total of (\d+) shown$/, 'Gjithsej $1 të shfaqura'],
    // Dashboard
    [new RegExp('^([▲▼]) ' + M + ' in the last 30 days$'), '$1 $2 në 30 ditët e fundit'],
    [/^You kept (\d+)% of your (\S+) income$/, 'Kurseve $1% të të ardhurave të muajit $2'],
    [/^Nothing recorded in (\S+) yet$/, 'Ende asgjë e regjistruar në muajin $1'],
    [new RegExp('^' + M + ' spent so far in (\\S+)$'), '$1 të shpenzuara deri tani në muajin $2'],
    [new RegExp('^You spent ' + M + ' more than you earned in (\\S+)$'), 'Shpenzove $1 më shumë se sa fitove në muajin $2'],
    [/^You are on track: you saved (\d+)% this month, above your (\d+)% target\.(?: Spending is lower than in (\S+)\.)?$/, function (m, a, b, c) { return 'Je në rrugë të mbarë: kursove ' + a + '% këtë muaj, mbi synimin tënd prej ' + b + '%.' + (c ? ' Shpenzimet janë më të ulëta se në muajin ' + c + '.' : ''); }],
    [new RegExp('^Save ' + M + ' more this month to reach your (\\d+)% savings target\\.(?: Spending is lower than in (\\S+)\\.)?$'), function (m, a, b, c) { return 'Kurse edhe ' + a + ' këtë muaj për të arritur synimin e kursimit prej ' + b + '%.' + (c ? ' Shpenzimet janë më të ulëta se në muajin ' + c + '.' : ''); }],
    [/^Your biggest expense this month is (.+) \((.+)\)\.(?: Spending is lower than in (\S+)\.)?$/, function (m, a, b, c) { return 'Shpenzimi yt më i madh këtë muaj është ' + word(a.charAt(0).toUpperCase() + a.slice(1)).toLowerCase() + ' (' + b + ').' + (c ? ' Shpenzimet janë më të ulëta se në muajin ' + c + '.' : ''); }],
    [/^(.+) (is|are) over budget this month by (.+)\.(?: Spending is lower than in (\S+)\.)?$/, function (m, a, v, b, c) { return a.split(' and ').map(word).join(' dhe ') + ' ' + (v === 'is' ? 'është' : 'janë') + ' mbi buxhet këtë muaj me ' + b + '.' + (c ? ' Shpenzimet janë më të ulëta se në muajin ' + c + '.' : ''); }],
    [/^European Central Bank rates from (.+)\. ALL and MKD are approximate\.$/, 'Kurset e Bankës Qendrore Evropiane nga $1. ALL dhe MKD janë të përafërta.'],
    [new RegExp('^' + M + ' of ' + M + '$'), '$1 nga $2'],
    // Budgets
    [/^(.+) · (\d+) days? left$/, function (m, a, n) { return a + ' · ' + n + ' ' + pl(n, 'ditë', 'ditë') + ' të mbetura'; }],
    [/^(.+) · past month$/, '$1 · muaj i kaluar'],
    [new RegExp('^Spent of your ' + M + ' budget$'), 'Shpenzuar nga buxheti yt prej $1'],
    [new RegExp('^' + M + ' (left|over)(?: · on pace for ' + M + '( by month end)?)?$'), function (m, a, w, f, e) { return a + (w === 'left' ? ' mbetur' : ' mbi limit') + (f ? ' · me këtë ritëm ' + f + (e ? ' në fund të muajit' : '') : ''); }],
    [new RegExp('^of ' + M + '$'), 'nga $1'],
    [/^([^€$£\d]+) budget$/, function (m, a) { return 'Buxheti: ' + word(a); }],
    [/^(\d+) over · (\d+) total$/, '$1 mbi limit · $2 gjithsej'],
    [/^You: (\d+)%$/, 'Ti: $1%'],
    [/^Needs · (\d+)%$/, 'Nevoja · $1%'],
    [/^Wants · (\d+)%$/, 'Dëshira · $1%'],
    [/^Savings · (\d+)%$/, 'Kursime · $1%'],
    [new RegExp('^avg ' + M + '/month$'), 'mesatarja $1/muaj'],
    // Reports
    [/^You saved (.+) in (\d+) months?$/, function (m, a, n) { return 'Kurseve ' + a + ' në ' + n + ' ' + pl(n, 'muaj', 'muaj'); }],
    [/^(\S+ \d{4}) to (\S+ \d{4})$/, '$1 deri $2'],
    [/^(\d+) no-spend days?\. Busiest day: (.+) \((.+)\)\. Savings transfers are not counted\.$/, function (m, n, d, v) { return n + ' ' + pl(n, 'ditë', 'ditë') + ' pa shpenzime. Dita më e ngarkuar: ' + d + ' (' + v + '). Transfertat në kursime nuk llogariten.'; }],
    [/^Income of (.+) added$/, 'U shtuan të ardhura prej $1'],
    [/^Expense of (.+) added$/, 'U shtua shpenzim prej $1'],
    [/^Showing (\d+) of (\d+) features$/, 'Po shfaqen $1 nga $2 veçori'],
    [/^No feature matches “(.+)”\.$/, 'Asnjë veçori nuk përputhet me “$1”.'],
    [/^Welcome, (.+)\. Your account was created on this device only\.$/, 'Mirë se erdhe, $1. Llogaria u krijua vetëm në këtë pajisje.'],
    // Landing calculator
    [/^(\d+) years?$/, function (m, n) { return n + ' ' + pl(n, 'vit', 'vjet'); }],
    [/^(\d+)y$/, '$1v']
  ];

  /* ---------------------------------------------------------
     Translate one string (keeps the spaces around it)
     --------------------------------------------------------- */
  function translate(raw) {
    var key = raw.replace(/\s+/g, ' ').trim();
    if (!key || !/[A-Za-z]/.test(key)) return null;
    var out = DICT[key];
    if (out === undefined) {
      for (var i = 0; i < PATTERNS.length; i++) {
        var re = PATTERNS[i][0], fn = PATTERNS[i][1];
        if (re.test(key)) { out = key.replace(re, fn); break; }
      }
    }
    // "Groceries · Saturday", "Housing · 2 Jul 2026": translate each part
    if (out === undefined && key.indexOf(' · ') > 0) {
      var parts = key.split(' · ');
      var changed = false;
      var done = parts.map(function (p) { var t = DICT[p]; if (t !== undefined) { changed = true; return t; } return p; });
      if (changed) out = done.join(' · ');
    }
    // Month names inside a sentence are written in lower case: "të muajit dhjetor"
    if (out !== undefined) out = out.replace(/(muajit|muajin) ([A-ZË][a-zë]+)/g, function (m, w, month) { return w + ' ' + month.toLowerCase(); });
    if (out === undefined || out === key) return null;
    var lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
    return lead + out + trail;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];

  function translateText(node) {
    var parent = node.parentNode;
    if (!parent || parent.nodeName === 'SCRIPT' || parent.nodeName === 'STYLE') return;
    // Calendar heads in reports: M T W T F S S → H M M E P S D
    if (parent.classList && parent.classList.contains('cal-head')) {
      var idx = Array.prototype.indexOf.call(parent.parentNode.querySelectorAll('.cal-head'), parent);
      if (CAL[idx] && node.nodeValue !== CAL[idx]) node.nodeValue = CAL[idx];
      return;
    }
    var t = translate(node.nodeValue);
    if (t !== null) node.nodeValue = t;
  }

  function translateAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (v) { var t = translate(v); if (t !== null) el.setAttribute(ATTRS[i], t); }
    }
    // Built-in category names in the Settings table are shown in inputs
    if (el.matches && el.matches('input[data-field="name"]') && DICT[el.value] !== undefined && !el.dataset.i18n) {
      el.dataset.i18n = '1';
      el.value = DICT[el.value];
      el.defaultValue = el.value;
    }
  }

  function walk(root) {
    if (root.nodeType === 3) { translateText(root); return; }
    if (root.nodeType !== 1) return;
    translateAttrs(root);
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    var n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) translateText(n); else translateAttrs(n);
    }
  }

  /* ---------------------------------------------------------
     Language switch (EN | SQ buttons)
     --------------------------------------------------------- */
  function makeSwitch() {
    var box = document.createElement('div');
    box.className = 'lang-switch';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', lang === 'sq' ? 'Gjuha' : 'Language');
    [['en', 'EN', 'English'], ['sq', 'SQ', 'Shqip']].forEach(function (l) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = l[1];
      b.title = l[2];
      b.setAttribute('lang', l[0]);
      b.setAttribute('aria-pressed', String(lang === l[0]));
      b.addEventListener('click', function () {
        if (l[0] === lang) return;
        try { localStorage.setItem(KEY, l[0]); } catch (e) { /* ignore */ }
        location.reload();
      });
      box.appendChild(b);
    });
    return box;
  }

  function placeSwitch() {
    if (!document.body) return;
    var spots = [
      ['.topbar-actions', 'prepend'],     // app pages (vanilla and React)
      ['.site-header .header-inner', 'append'], // home page
      ['.auth-main', 'prepend']           // login / register
    ];
    for (var i = 0; i < spots.length; i++) {
      var host = document.querySelector(spots[i][0]);
      if (host) {
        if (!host.querySelector(':scope > .lang-switch')) {
          var s = makeSwitch();
          if (spots[i][1] === 'prepend') host.insertBefore(s, host.firstChild); else host.appendChild(s);
        }
        return;
      }
    }
  }

  window.SavelyI18n = { lang: lang, translate: function (s) { return lang === 'sq' ? (translate(s) || s) : s; } };

  /* ---------------------------------------------------------
     Start: watch the DOM for new or changed content
     --------------------------------------------------------- */
  var busy = false;
  var observer = new MutationObserver(function (records) {
    if (busy) return;
    busy = true;
    try {
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        if (lang === 'sq') {
          if (r.type === 'characterData') translateText(r.target);
          else if (r.type === 'attributes') translateAttrs(r.target);
          else for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
        }
      }
      placeSwitch();
      if (lang === 'sq') { var tt = translate(document.title); if (tt !== null) document.title = tt; }
    } finally {
      busy = false;
    }
  });
  observer.observe(document.documentElement, {
    childList: true, subtree: true, characterData: true,
    attributes: lang === 'sq', attributeFilter: lang === 'sq' ? ATTRS : undefined
  });

  document.addEventListener('DOMContentLoaded', function () {
    if (lang === 'sq') walk(document.documentElement);
    placeSwitch();
  });
})();
