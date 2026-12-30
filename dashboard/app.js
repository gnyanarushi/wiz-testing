let allTests = [];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderStats(data) {
  for (const key of ['total', 'passed', 'failed', 'skipped', 'flaky']) {
    document.getElementById(key).textContent = data[key] ?? 0;
  }

  const date = new Date(data.generatedAt);

  document.getElementById('updatedAt').textContent =
    Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString();
}

function renderTests(filter = 'all') {
  const tbody = document.getElementById('testResults');
  tbody.replaceChildren();

  const filtered = allTests.filter(
    (test) => filter === 'all' || test.status === filter
  );

  if (!filtered.length) {
    const row = element('tr');
    const cell = element('td', '', 'No test results available.');
    cell.colSpan = 3;
    row.append(cell);
    tbody.append(row);
    return;
  }

  for (const test of filtered) {
    const row = element('tr');

    const title = element('td', '', test.title);

    const statusCell = element('td');
    const status = element(
      'span',
      `status status-${test.status}`,
      test.status
    );
    statusCell.append(status);

    const duration = element(
      'td',
      '',
      `${(test.duration / 1000).toFixed(2)}s`
    );

    row.append(title, statusCell, duration);
    tbody.append(row);
  }
}

async function loadDashboard() {
  try {
    const response = await fetch('./results.json', {
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Could not load results (${response.status}).`);
    }

    const data = await response.json();
    if (!data || !Array.isArray(data.tests)) {
      throw new Error('The results file has an invalid format.');
    }

    allTests = data.tests;
    renderStats(data);
    renderTests();
  } catch (error) {
    const row = element('tr');
    const cell = element(
      'td',
      '',
      `Unable to load test results. Start the dashboard with "npm run dashboard". ${error.message}`
    );
    cell.colSpan = 3;
    row.append(cell);
    document.getElementById('testResults').replaceChildren(row);
  }
}

document.getElementById('filter').addEventListener('change', (event) => {
  renderTests(event.target.value);
});

loadDashboard();