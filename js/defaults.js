/* Starting tools, used only in local mode (no API_URL) and as a first paint
   before the spreadsheet answers. The spreadsheet is the source of truth. */
window.DEFAULT_LINES = [
  {
    id: 'ame-ledger', order: 1, title: 'AME Ledger',
    description: 'Weekly AME trackers. Upload the raw Excel export and the tables, totals and email-ready reports update on their own.',
    url: 'https://nycollasprobst.github.io/AME-ledger/',
    category: 'Billing', status: 'live', color: 'blue', newTab: true, hidden: false, opens: 0
  },
  {
    id: 'expired-rtdd', order: 2, title: 'Expired RTDD - Dashboard',
    description: 'Orders past their RTDD: charge-up follow-ups, ODM replies and the orders still waiting for an answer.',
    url: '', category: 'Orders', status: 'live', color: 'brass', newTab: true, hidden: false, opens: 0
  },
  {
    id: 'cara-tickets', order: 3, title: 'CARA Tickets dashboard',
    description: 'CARA tickets in one view: what is open, who opened it and how long it has been waiting.',
    url: '', category: 'Tickets', status: 'live', color: 'violet', newTab: true, hidden: false, opens: 0
  }
];

/* Colours a tool card can use (keys are stored in the spreadsheet). */
window.CORD_COLORS = {
  blue:   { name: 'Blue',     main: '#3D63F2', soft: '#E8EDFE' },
  green:  { name: 'Green',    main: '#12996A', soft: '#E2F5EE' },
  brass:  { name: 'Amber',    main: '#C47A0A', soft: '#FCF0DC' },
  red:    { name: 'Red',      main: '#D9452F', soft: '#FCE8E4' },
  violet: { name: 'Violet',   main: '#7655E8', soft: '#EEE9FD' },
  ivory:  { name: 'Graphite', main: '#475263', soft: '#EBEDF0' }
};
