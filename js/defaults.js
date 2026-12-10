/* Starting tools, used only in local mode (no API_URL) and as a first paint
   before the spreadsheet answers. The spreadsheet is the source of truth. */
/* Starting logos (SVG). New logos are uploaded from the developer area. */
window.DEFAULT_LOGOS = {
  'ame-ledger': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiI+PGNpcmNsZSBjeD0iMTYiIGN5PSIxNiIgcj0iMTUiIGZpbGw9IiMwMDAiLz48Y2lyY2xlIGN4PSIxNiIgY3k9IjE2IiByPSIxMi41IiBmaWxsPSIjZmZmIi8+PHBhdGggZD0iTTE2IDE2VjVhMTEgMTEgMCAwIDEgMTEgMTF6IiBmaWxsPSIjZmZmIi8+PHBhdGggZD0iTTE2IDE2aDExYTExIDExIDAgMCAxLTExIDExeiIgZmlsbD0iIzAwMCIvPjxwYXRoIGQ9Ik0xNiAxNlYyN0ExMSAxMSAwIDAgMSA1IDE2eiIgZmlsbD0iI2ZmZiIvPjxwYXRoIGQ9Ik0xNiAxNkg1QTExIDExIDAgMCAxIDE2IDV6IiBmaWxsPSIjZDgxZTEzIi8+PC9zdmc+',
  'expired-rtdd': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiI+PGNpcmNsZSBjeD0iMTYiIGN5PSIxNiIgcj0iMTUiIGZpbGw9IiMxNjE4MUQiLz48Y2lyY2xlIGN4PSIxNiIgY3k9IjE2IiByPSIxMi41IiBmaWxsPSIjZmZmIi8+PHBhdGggZD0iTTE2IDE2VjVhMTEgMTEgMCAwIDEgOS41MyAxNi41eiIgZmlsbD0iI0YyQTUxNiIvPjxwYXRoIGQ9Ik0xNiAxNlY3LjIiIHN0cm9rZT0iIzE2MTgxRCIgc3Ryb2tlLXdpZHRoPSIyLjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0xNiAxNmw1LjYgMy4yIiBzdHJva2U9IiMxNjE4MUQiIHN0cm9rZS13aWR0aD0iMi4yIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48Y2lyY2xlIGN4PSIxNiIgY3k9IjE2IiByPSIxLjkiIGZpbGw9IiMxNjE4MUQiLz48Y2lyY2xlIGN4PSIyNi4yIiBjeT0iNS44IiByPSI0LjQiIGZpbGw9IiNFNTM5MkEiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIxLjYiLz48cGF0aCBkPSJNMjYuMiAzLjl2Mi40IiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48Y2lyY2xlIGN4PSIyNi4yIiBjeT0iNy45IiByPSIuODUiIGZpbGw9IiNmZmYiLz48L3N2Zz4=',
  'cara-tickets': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiI+PGcgdHJhbnNmb3JtPSJyb3RhdGUoLTEyIDE2IDE2KSB0cmFuc2xhdGUoMS41IC0zLjIpIj48cGF0aCBkPSJNNyA4SDI1YTMgMyAwIDAgMSAzIDNWMTMuNWEyLjUgMi41IDAgMCAwIDAgNVYyMWEzIDMgMCAwIDEtMyAzSDdhMyAzIDAgMCAxLTMtM1YxOC41YTIuNSAyLjUgMCAwIDAgMC01VjExYTMgMyAwIDAgMSAzLTN6IiBmaWxsPSIjQ0ZDM0ZBIi8+PC9nPjxnIHRyYW5zZm9ybT0icm90YXRlKC02IDE2IDE2KSB0cmFuc2xhdGUoMCAyLjIpIj48cGF0aCBkPSJNNyA4SDI1YTMgMyAwIDAgMSAzIDNWMTMuNWEyLjUgMi41IDAgMCAwIDAgNVYyMWEzIDMgMCAwIDEtMyAzSDdhMyAzIDAgMCAxLTMtM1YxOC41YTIuNSAyLjUgMCAwIDAgMC01VjExYTMgMyAwIDAgMSAzLTN6IiBmaWxsPSIjNkE0N0U2Ii8+PHBhdGggZD0iTTIxLjIgMTAuNlYyMS40IiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iMS40IiBzdHJva2UtZGFzaGFycmF5PSIxLjYgMS45IiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cmVjdCB4PSI4IiB5PSIxMiIgd2lkdGg9IjkuNSIgaGVpZ2h0PSIyLjIiIHJ4PSIxLjEiIGZpbGw9IiNmZmYiLz48cmVjdCB4PSI4IiB5PSIxNi4yIiB3aWR0aD0iNiIgaGVpZ2h0PSIyLjIiIHJ4PSIxLjEiIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iLjciLz48L2c+PC9zdmc+'
};

window.DEFAULT_LINES = [
  {
    id: 'ame-ledger', logo: window.DEFAULT_LOGOS['ame-ledger'], order: 1, title: 'AME Ledger',
    description: 'Weekly AME trackers. Upload the raw Excel export and the tables, totals and email-ready reports update on their own.',
    url: 'https://nycollasprobst.github.io/AME-ledger/',
    developer: 'Nycollas Probst', category: 'Billing', status: 'live', color: 'blue', newTab: true, hidden: false, opens: 0
  },
  {
    id: 'expired-rtdd', logo: window.DEFAULT_LOGOS['expired-rtdd'], order: 2, title: 'Expired RTDD - Dashboard',
    description: 'Orders past their RTDD: charge-up follow-ups, ODM replies and the orders still waiting for an answer.',
    url: 'https://nycollasprobst.github.io/Cards-site/expired-rtdd/', developer: 'Nycollas Probst', category: 'Orders', status: 'live', color: 'brass', newTab: true, hidden: false, opens: 0
  },
  {
    id: 'cara-tickets', logo: window.DEFAULT_LOGOS['cara-tickets'], order: 3, title: 'CARA Tickets dashboard',
    description: 'CARA tickets in one view: what is open, who opened it and how long it has been waiting.',
    url: 'https://nycollasprobst.github.io/Cards-site/cara-tickets/', developer: 'Nycollas Probst', category: 'Tickets', status: 'live', color: 'violet', newTab: true, hidden: false, opens: 0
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
