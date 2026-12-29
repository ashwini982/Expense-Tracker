// Pure HTML5 Canvas + Vanilla JavaScript Charts (No external chart libraries)
window.CopperCharts = (function () {
  const PALETTE = ['#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#10b981', '#f59e0b', '#ef4444', '#64748b'];

  function setupCanvas(canvas) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(rect.width, 240);
    const height = Math.max(rect.height, 200);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function getCssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function formatShort(val, currency) {
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    if (abs >= 1000) {
      return `${sign}${currency}${(abs / 1000).toFixed(1)}k`;
    }
    return `${sign}${currency}${abs.toFixed(0)}`;
  }

  function ensureTooltip(container) {
    let tip = container.querySelector('.canvas-tooltip');
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'canvas-tooltip';
      Object.assign(tip.style, {
        position: 'absolute',
        pointerEvents: 'none',
        padding: '8px 12px',
        borderRadius: '10px',
        fontSize: '12px',
        fontWeight: '600',
        background: 'var(--color-bg-alt)',
        border: '1px solid var(--color-border)',
        color: 'var(--color-text)',
        boxShadow: '0 8px 20px rgba(0,0,0,0.28)',
        opacity: '0',
        transition: 'opacity 0.12s ease',
        zIndex: '10',
        whiteSpace: 'nowrap'
      });
      container.appendChild(tip);
    }
    return tip;
  }

  function renderBarChart(canvasId, data, currency = '$') {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const container = canvas.parentElement;
    const { ctx, width, height } = setupCanvas(canvas);
    const tip = ensureTooltip(container);

    const mutedColor = getCssVar('--color-text-muted', '#94a3b8');
    const borderColor = getCssVar('--color-border', 'rgba(255,255,255,0.1)');
    const incomeColor = getCssVar('--color-success', '#10b981');
    const expenseColor = getCssVar('--color-danger', '#ef4444');

    const pad = { top: 20, right: 16, bottom: 44, left: 52 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    let maxVal = 100;
    data.forEach(d => {
      maxVal = Math.max(maxVal, Number(d.income) || 0, Number(d.expense) || 0);
    });
    maxVal *= 1.15;

    ctx.clearRect(0, 0, width, height);

    // Horizontal grid lines + Y labels
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const y = pad.top + plotH - (plotH * i) / steps;
      const val = (maxVal * i) / steps;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      ctx.fillStyle = mutedColor;
      ctx.fillText(formatShort(val, currency), pad.left - 8, y);
    }

    const groupW = plotW / Math.max(data.length, 1);
    const barW = Math.min(22, Math.max(8, groupW * 0.26));
    const barsMeta = [];

    data.forEach((d, idx) => {
      const cx = pad.left + groupW * idx + groupW / 2;
      const inc = Number(d.income) || 0;
      const exp = Number(d.expense) || 0;

      const incH = (inc / maxVal) * plotH;
      const expH = (exp / maxVal) * plotH;

      const x1 = cx - barW - 3;
      const y1 = pad.top + plotH - incH;
      ctx.fillStyle = incomeColor;
      roundTopRect(ctx, x1, y1, barW, incH, 5);

      const x2 = cx + 3;
      const y2 = pad.top + plotH - expH;
      ctx.fillStyle = expenseColor;
      roundTopRect(ctx, x2, y2, barW, expH, 5);

      ctx.fillStyle = mutedColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(d.name, cx, pad.top + plotH + 8);

      barsMeta.push({ x: cx - groupW / 2, w: groupW, label: d.name, inc, exp });
    });

    // Legend
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const legY = height - 10;
    ctx.fillStyle = incomeColor;
    ctx.fillRect(pad.left, legY - 4, 10, 10);
    ctx.fillStyle = mutedColor;
    ctx.fillText('Income', pad.left + 15, legY + 1);

    ctx.fillStyle = expenseColor;
    ctx.fillRect(pad.left + 75, legY - 4, 10, 10);
    ctx.fillStyle = mutedColor;
    ctx.fillText('Expense', pad.left + 90, legY + 1);

    canvas.onmousemove = (e) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const hit = barsMeta.find(b => mx >= b.x && mx <= b.x + b.w);
      if (!hit) {
        tip.style.opacity = '0';
        return;
      }
      tip.innerHTML = `<div>${hit.label}</div><div style="color:${incomeColor}">Income: ${currency}${hit.inc.toFixed(2)}</div><div style="color:${expenseColor}">Expense: ${currency}${hit.exp.toFixed(2)}</div>`;
      tip.style.left = `${Math.min(mx + 12, width - 140)}px`;
      tip.style.top = '12px';
      tip.style.opacity = '1';
    };
    canvas.onmouseleave = () => { tip.style.opacity = '0'; };
  }

  function renderDonutChart(canvasId, categoryMap, currency = '$') {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const container = canvas.parentElement;
    const { ctx, width, height } = setupCanvas(canvas);
    const tip = ensureTooltip(container);

    const textColor = getCssVar('--color-text', '#f8fafc');
    const mutedColor = getCssVar('--color-text-muted', '#94a3b8');

    const entries = Object.entries(categoryMap || {})
      .map(([name, val]) => ({ name, value: parseFloat(val) || 0 }))
      .filter(e => e.value > 0);

    ctx.clearRect(0, 0, width, height);

    if (entries.length === 0) {
      ctx.fillStyle = mutedColor;
      ctx.font = '13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('No expense transactions recorded yet.', width / 2, height / 2);
      return;
    }

    const total = entries.reduce((sum, e) => sum + e.value, 0);
    const legendHeight = Math.ceil(entries.length / 2) * 18 + 10;
    const availH = Math.max(height - legendHeight, 130);
    const cx = width / 2;
    const cy = availH / 2;
    const outerR = Math.min(width, availH) * 0.38;
    const innerR = outerR * 0.62;

    let startAngle = -Math.PI / 2;
    const slices = [];

    entries.forEach((entry, i) => {
      const sliceAngle = (entry.value / total) * Math.PI * 2;
      const endAngle = startAngle + sliceAngle;
      const color = PALETTE[i % PALETTE.length];

      ctx.beginPath();
      ctx.arc(cx, cy, outerR, startAngle, endAngle);
      ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      slices.push({ startAngle, endAngle, color, ...entry });
      startAngle = endAngle;
    });

    // Center Total
    ctx.fillStyle = mutedColor;
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Total', cx, cy - 9);
    ctx.fillStyle = textColor;
    ctx.font = 'bold 14px Outfit, sans-serif';
    ctx.fillText(formatShort(total, currency), cx, cy + 9);

    // Legend below
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    entries.forEach((entry, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const lx = width * 0.1 + col * (width * 0.44);
      const ly = availH + 6 + row * 18;
      ctx.fillStyle = PALETTE[i % PALETTE.length];
      ctx.fillRect(lx, ly - 4, 9, 9);
      ctx.fillStyle = mutedColor;
      ctx.fillText(`${entry.name} (${Math.round((entry.value / total) * 100)}%)`, lx + 14, ly + 1);
    });

    canvas.onmousemove = (e) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      const dx = mx - cx;
      const dy = my - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < innerR || dist > outerR) {
        tip.style.opacity = '0';
        return;
      }
      let ang = Math.atan2(dy, dx);
      if (ang < -Math.PI / 2) ang += Math.PI * 2;
      const hit = slices.find(s => ang >= s.startAngle && ang <= s.endAngle);
      if (!hit) {
        tip.style.opacity = '0';
        return;
      }
      tip.innerHTML = `<span style="color:${hit.color}">&#9679;</span> ${hit.name}: <strong>${currency}${hit.value.toFixed(2)}</strong>`;
      tip.style.left = `${Math.min(mx + 12, width - 140)}px`;
      tip.style.top = `${Math.max(my - 28, 8)}px`;
      tip.style.opacity = '1';
    };
    canvas.onmouseleave = () => { tip.style.opacity = '0'; };
  }

  function renderLineChart(canvasId, labels, datasets, currency = '$') {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const container = canvas.parentElement;
    const { ctx, width, height } = setupCanvas(canvas);
    const tip = ensureTooltip(container);

    const mutedColor = getCssVar('--color-text-muted', '#94a3b8');
    const borderColor = getCssVar('--color-border', 'rgba(255,255,255,0.1)');

    ctx.clearRect(0, 0, width, height);

    if (!labels || labels.length === 0) {
      ctx.fillStyle = mutedColor;
      ctx.font = '13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('No trend data available in selected range.', width / 2, height / 2);
      return;
    }

    const pad = { top: 20, right: 20, bottom: 44, left: 56 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    let minVal = 0;
    let maxVal = 100;
    datasets.forEach(ds => {
      ds.values.forEach(v => {
        minVal = Math.min(minVal, v);
        maxVal = Math.max(maxVal, v);
      });
    });
    if (maxVal === minVal) maxVal = minVal + 100;
    maxVal *= 1.12;
    if (minVal < 0) minVal *= 1.12;
    const span = maxVal - minVal;

    // Grid
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const y = pad.top + plotH - (plotH * i) / steps;
      const val = minVal + (span * i) / steps;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      ctx.fillStyle = mutedColor;
      ctx.fillText(formatShort(val, currency), pad.left - 8, y);
    }

    const xStep = labels.length > 1 ? plotW / (labels.length - 1) : 0;
    const pointsMeta = labels.map((lbl, idx) => ({
      x: labels.length === 1 ? pad.left + plotW / 2 : pad.left + xStep * idx,
      label: lbl,
      values: []
    }));

    datasets.forEach((ds) => {
      const color = ds.color || getCssVar('--color-primary', '#3b82f6');
      const coords = ds.values.map((v, idx) => {
        const x = pointsMeta[idx].x;
        const y = pad.top + plotH - ((v - minVal) / span) * plotH;
        pointsMeta[idx].values.push({ name: ds.label, val: v, color });
        return { x, y };
      });

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      coords.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      coords.forEach(pt => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      });
    });

    // X labels (limit density if many dates)
    ctx.fillStyle = mutedColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const skip = Math.max(1, Math.ceil(labels.length / 7));
    pointsMeta.forEach((pt, idx) => {
      if (idx % skip === 0 || idx === labels.length - 1) {
        ctx.fillText(pt.label, pt.x, pad.top + plotH + 8);
      }
    });

    // Legend
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let lx = pad.left;
    const legY = height - 10;
    datasets.forEach(ds => {
      const color = ds.color || getCssVar('--color-primary', '#3b82f6');
      ctx.fillStyle = color;
      ctx.fillRect(lx, legY - 4, 10, 10);
      ctx.fillStyle = mutedColor;
      ctx.fillText(ds.label, lx + 14, legY + 1);
      lx += 24 + ds.label.length * 7;
    });

    canvas.onmousemove = (e) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      let nearest = null;
      let bestDist = Infinity;
      pointsMeta.forEach(pt => {
        const d = Math.abs(mx - pt.x);
        if (d < bestDist) {
          bestDist = d;
          nearest = pt;
        }
      });
      if (!nearest || bestDist > 45) {
        tip.style.opacity = '0';
        return;
      }
      const rows = nearest.values
        .map(v => `<div style="color:${v.color}">${v.name}: ${currency}${Number(v.val).toFixed(2)}</div>`)
        .join('');
      tip.innerHTML = `<div>${nearest.label}</div>${rows}`;
      tip.style.left = `${Math.min(nearest.x + 12, width - 150)}px`;
      tip.style.top = '12px';
      tip.style.opacity = '1';
    };
    canvas.onmouseleave = () => { tip.style.opacity = '0'; };
  }

  function roundTopRect(ctx, x, y, w, h, r) {
    if (h <= 0) return;
    const rad = Math.min(r, w / 2, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  return { renderBarChart, renderDonutChart, renderLineChart };
})();
