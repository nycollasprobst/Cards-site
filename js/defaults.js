/* Starting tools, used only in local mode (no API_URL) and as a first paint
   before the spreadsheet answers. The spreadsheet is the source of truth. */
window.DEFAULT_LINES = [
  {
    id: 'ame-ledger', order: 1, title: 'AME Ledger',
    description: 'Weekly AME trackers. Upload the raw Excel export and the tables, totals and email-ready reports update on their own.',
    url: 'https://nycollasprobst.github.io/AME-ledger/',
    category: 'Billing', status: 'live', color: 'brass', newTab: true, hidden: false, opens: 0
  },
  {
    id: 'expired-rtdd', order: 2, title: 'Expired RTDD - Dashboard',
    description: 'Orders past their RTDD: charge-up follow-ups, ODM replies and the orders still waiting for an answer.',
    url: '', category: 'Orders', status: 'live', color: 'red', newTab: true, hidden: false, opens: 0
  },
  {
    id: 'cara-tickets', order: 3, title: 'CARA Tickets dashboard',
    description: 'CARA tickets in one view: what is open, who opened it and how long it has been waiting.',
    url: '', category: 'Tickets', status: 'live', color: 'blue', newTab: true, hidden: false, opens: 0
  }
];

/* Patch-cord colours a tool can use. */
window.CORD_COLORS = {
  brass:  { name: 'Brass',  main: '#D4A84B', dark: '#7A5A17' },
  red:    { name: 'Red',    main: '#E5533D', dark: '#7A2418' },
  blue:   { name: 'Blue',   main: '#4C8DF6', dark: '#1D3F7A' },
  green:  { name: 'Green',  main: '#3FBF7F', dark: '#175C3A' },
  violet: { name: 'Violet', main: '#9A7BF0', dark: '#45318A' },
  ivory:  { name: 'Ivory',  main: '#E8E1CF', dark: '#7D7563' }
};
