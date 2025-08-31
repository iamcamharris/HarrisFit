/* LeanTrack – workouts + nutrition tracker (localStorage) */

const $ = sel => document.querySelector(sel);
const todayKey = () => (new Date($('#date').value || new Date())).toISOString().slice(0,10);
const KEY = 'leantrack-data-v1';

// Default workout templates (7-day cycle)
const templates = {
  "Day 1 – Upper Push": [
    { ex:'Bench Press', sets:4, reps:'6–8' },
    { ex:'Overhead Press', sets:3, reps:'8' },
    { ex:'Incline DB Press', sets:3, reps:'10' },
    { ex:'Lateral Raises', sets:3, reps:'12–15' },
    { ex:'Triceps (Dips/Pushdown)', sets:3, reps:'12–15' },
    { ex:'Weighted Plank (sec)', sets:3, reps:'45' }
  ],
  "Day 2 – Lower Body": [
    { ex:'Squat (Barbell/Goblet)', sets:4, reps:'6–8' },
    { ex:'Romanian Deadlift', sets:3, reps:'8–10' },
    { ex:'Walking Lunges / Leg Press', sets:3, reps:'12' },
    { ex:'Calf Raises', sets:3, reps:'15–20' },
    { ex:'Hanging Leg Raises', sets:3, reps:'12–15' }
  ],
  "Day 3 – Active Recovery": [
    { ex:'Zone 2 Cardio (min)', sets:1, reps:'30–40' },
    { ex:'Mobility/Stretch (min)', sets:1, reps:'15–20' }
  ],
  "Day 4 – Upper Pull": [
    { ex:'Pull-Ups or Lat Pulldown', sets:4, reps:'6–8' },
    { ex:'Row (Barbell/DB)', sets:3, reps:'8–10' },
    { ex:'Face Pulls / Rear Delt Fly', sets:3, reps:'12–15' },
    { ex:'Biceps Curls', sets:3, reps:'10–12' },
    { ex:'Hammer Curls', sets:3, reps:'12' },
    { ex:'Ab Wheel Rollouts', sets:3, reps:'10–12' }
  ],
  "Day 5 – HIIT + Core / Lower": [
    { ex:'Sprints (30s on / 90s off)', sets:8, reps:'—' },
    { ex:'Bulgarian Split Squat (per leg)', sets:3, reps:'10' },
    { ex:'Glute Bridge / Hip Thrust', sets:3, reps:'12' },
    { ex:'Side Planks (sec each)', sets:3, reps:'45' }
  ],
  "Day 6 – Full Body Circuit (optional)": [
    { ex:'Push-Ups', sets:3, reps:'15–20' },
    { ex:'Rows', sets:3, reps:'12–15' },
    { ex:'Squats (bodyweight/DB)', sets:3, reps:'12–15' },
    { ex:'Shoulder Press (DB)', sets:3, reps:'10–12' }
  ],
  "Day 7 – Rest": [
    { ex:'Walk (steps)', sets:1, reps:'8000–10000' },
    { ex:'Stretch/Breathwork (min)', sets:1, reps:'10' }
  ]
};

// Populate template selector
const daySel = $('#templateDay');
Object.keys(templates).forEach(k => {
  const opt = document.createElement('option'); opt.value = k; opt.textContent = k; daySel.appendChild(opt);
});

// Render workout rows for chosen template
function renderWorkout(templateKey, existing=[]) {
  const list = $('#workoutList');
  list.innerHTML = '';
  const items = JSON.parse(JSON.stringify(templates[templateKey] || []));
  // merge existing (weights/notes) if present
  items.forEach((it, i) => {
    const row = document.createElement('div');
    row.className = 'grid';
    row.innerHTML = `
      <label>Exercise
        <input type="text" value="${(existing[i]?.ex) || it.ex}" data-i="${i}" class="ex">
      </label>
      <label>Sets
        <input type="number" min="0" value="${(existing[i]?.sets) || it.sets}" data-i="${i}" class="sets">
      </label>
      <label>Reps
        <input type="text" value="${(existing[i]?.reps) || it.reps}" data-i="${i}" class="reps">
      </label>
      <label>Load / Notes
        <input type="text" value="${existing[i]?.load || ''}" data-i="${i}" class="load">
      </label>
    `;
    list.appendChild(row);
  });
}

// Load/Save
function getData(){ try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
function setData(data){ localStorage.setItem(KEY, JSON.stringify(data)); }

function saveToday() {
  const data = getData();
  const k = todayKey();

  // collect workout rows
  const rows = [...document.querySelectorAll('#workoutList .grid')].map(row => ({
    ex: row.querySelector('.ex').value.trim(),
    sets: Number(row.querySelector('.sets').value || 0),
    reps: row.querySelector('.reps').value.trim(),
    load: row.querySelector('.load').value.trim()
  }));

  data[k] = {
    date: $('#date').value,
    recovery: Number($('#recovery').value || 0),
    water: Number($('#water').value || 0),
    templateDay: $('#templateDay').value,
    workout: rows,
    workoutNotes: $('#workoutNotes').value.trim(),
    nutrition: {
      protein: Number($('#protein').value || 0),
      carbs: Number($('#carbs').value || 0),
      fat: Number($('#fat').value || 0),
      calories: Number($('#calories').value || 0),
      meals: $('#meals').value.trim()
    }
  };
  setData(data);
  summarize();
  alert('Saved!');
}

function loadDate(dateStr) {
  $('#date').value = dateStr || new Date().toISOString().slice(0,10);
  const data = getData();
  const k = todayKey();
  const dayData = data[k] || {};
  $('#recovery').value = dayData.recovery || '';
  $('#water').value = dayData.water || '';
  $('#templateDay').value = dayData.templateDay || Object.keys(templates)[0];
  renderWorkout($('#templateDay').value, dayData.workout || []);
  $('#workoutNotes').value = dayData.workoutNotes || '';
  $('#protein').value = dayData.nutrition?.protein || '';
  $('#carbs').value = dayData.nutrition?.carbs || '';
  $('#fat').value = dayData.nutrition?.fat || '';
  $('#calories').value = dayData.nutrition?.calories || '';
  $('#meals').value = dayData.nutrition?.meals || '';
}

function resetToday() {
  if (!confirm('Clear today?')) return;
  const data = getData(); delete data[todayKey()]; setData(data);
  loadDate(new Date().toISOString().slice(0,10));
}

function summarize() {
  const data = getData();
  const now = new Date();
  const days = [...Array(7)].map((_,i)=>{
    const d = new Date(now); d.setDate(now.getDate()-i);
    return d.toISOString().slice(0,10);
  }).reverse();

  let prot=0, carbs=0, fat=0, cals=0, water=0, recs=[], workouts=0;
  const rows = days.map(k => {
    const d = data[k];
    if (d?.nutrition){ prot+=d.nutrition.protein||0; carbs+=d.nutrition.carbs||0; fat+=d.nutrition.fat||0; cals+=d.nutrition.calories||0; water+=d.water||0; }
    if (d?.recovery >= 0) recs.push(d.recovery);
    if (d?.workout?.length) workouts++;
    return `<tr>
      <td>${k}</td>
      <td>${d?.templateDay||'-'}</td>
      <td>${d?.recovery ?? '-'}</td>
      <td>${d?.nutrition?.protein ?? '-'}</td>
      <td>${d?.nutrition?.calories ?? '-'}</td>
      <td>${d?.water ?? '-'}</td>
    </tr>`;
  }).join('');

  const avg = n => (n/7).toFixed(0);
  const avgRec = recs.length ? Math.round(recs.reduce((a,b)=>a+b,0)/recs.length) : 0;

  $('#weeklySummary').innerHTML = `
    <div class="grid">
      <div><span class="badge">Avg Protein</span><div style="font-size:22px;margin-top:6px">${avg(prot)} g</div></div>
      <div><span class="badge">Avg Calories</span><div style="font-size:22px;margin-top:6px">${avg(cals)}</div></div>
      <div><span class="badge">Avg Water</span><div style="font-size:22px;margin-top:6px">${(water/7).toFixed(1)} L</div></div>
      <div><span class="badge">Avg Recovery</span><div style="font-size:22px;margin-top:6px">${avgRec}</div></div>
      <div><span class="badge">Workouts Logged</span><div style="font-size:22px;margin-top:6px">${workouts} / 7</div></div>
    </div>
    <table class="table">
      <thead><tr><th>Date</th><th>Template</th><th>Recovery</th><th>Protein (g)</th><th>Calories</th><th>Water (L)</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

// Export / Import
function exportJSON() {
  const blob = new Blob([localStorage.getItem(KEY) || '{}'], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download='leantrack-data.json'; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
}

function importJSON(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const incoming = JSON.parse(reader.result);
      const current = getData();
      setData(Object.assign(current, incoming));
      loadDate($('#date').value);
      summarize();
      alert('Import successful!');
    } catch(e) { alert('Invalid JSON.'); }
  };
  reader.readAsText(file);
}

// UI events
$('#saveBtn').addEventListener('click', saveToday);
$('#resetBtn').addEventListener('click', resetToday);
$('#date').addEventListener('change', () => loadDate($('#date').value));
$('#templateDay').addEventListener('change', () => renderWorkout($('#templateDay').value));
$('#exportBtn').addEventListener('click', exportJSON);
$('#importFile').addEventListener('change', e => e.target.files[0] && importJSON(e.target.files[0]));

$('#installHelpBtn').addEventListener('click', () => {
  const n = document.getElementById('installNotice');
  n.hidden = !n.hidden;
});

// Init with today
window.addEventListener('load', () => {
  $('#date').valueAsDate = new Date();
  loadDate();
  summarize();
});