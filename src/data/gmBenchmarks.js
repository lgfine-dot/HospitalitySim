// GM benchmark data — "Industry benchmark based on responses from practicing hotel GMs and ownership executives"
// Each scenario has benchmark scores per dimension as percentages (0-100)
const gmBenchmarks = {
  1: {
    label: 'Staffing Crisis at Crestview Resort',
    dimensions: [
      { label: 'Guest experience', benchmark: 82 },
      { label: 'Team morale', benchmark: 78 },
      { label: 'Operational integrity', benchmark: 85 },
    ],
    overall: 82,
  },
  2: {
    label: 'The Upsell at Pinnacle Convention Center',
    dimensions: [
      { label: 'Client experience', benchmark: 79 },
      { label: 'GM relationship', benchmark: 83 },
      { label: 'Operational integrity', benchmark: 80 },
    ],
    overall: 81,
  },
  3: {
    label: 'Crisis at Harborstone Resort',
    dimensions: [
      { label: 'Brand reputation', benchmark: 84 },
      { label: 'Guest trust', benchmark: 80 },
      { label: 'Team integrity', benchmark: 86 },
    ],
    overall: 83,
  },
};

export default gmBenchmarks;
