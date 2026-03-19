
// Data definition
const nuclearData = [
  {year: 2008, annual: 2338.0, cumulative: 59851.9},
  {year: 2009, annual: 2389.7, cumulative: 62241.6},
  {year: 2010, annual: 2062.6, cumulative: 64304.2},
  {year: 2011, annual: 2313.7, cumulative: 66617.9},
  {year: 2012, annual: 2410.8, cumulative: 69028.7},
  {year: 2013, annual: 1940.7, cumulative: 70969.4},
  {year: 2014, annual: 2339.4, cumulative: 73308.8},
  {year: 2015, annual: 2272.5, cumulative: 75581.3},
  {year: 2016, annual: 1969.2, cumulative: 77550.5},
  {year: 2017, annual: 2274.6, cumulative: 79825.1}
];

const lcoeBase = [
  {tech: "Utility Solar PV", min: 38, max: 78},
  {tech: "Onshore Wind", min: 37, max: 86},
  {tech: "Offshore Wind", min: 70, max: 157},
  {tech: "U.S. Nuclear", min: 141, max: 220}
].map(d => ({...d, mid: (d.min + d.max) / 2}));

const comparisonData = {
  nuclear: {
    label: "Nuclear",
    difficulty: "Highest: Radioactive hazard requires 10,000+ year secure isolation.",
    eol: "Steady accumulation. No active national permanent repository in the U.S.",
    metrics: ["Radioactive hazard", "10,000+ year isolation"],
    color: "#1e40af"
  },
  solar: {
    label: "Solar PV",
    difficulty: "High Volume: Massive panel waste at end of 25-30 year lifespan.",
    eol: "1.7-8M tonnes by 2030; grows to 60-78M tonnes by 2050 globally.",
    metrics: ["25-30 year lifespan", "60-78M tonnes by 2050"],
    color: "#f59e0b"
  },
  wind: {
    label: "Wind",
    difficulty: "Composite Challenge: Turbine blades are made of difficult-to-recycle thermosets.",
    eol: "2.2M tons blade waste by 2050. ~78% of blades landfilled without policy.",
    metrics: ["85-90% mass recyclable", "78% blades landfilled"],
    color: "#10b981"
  }
};

// Render Waste Chart using D3
function renderWasteChart(view = "Accumulation") {
  const container = d3.select("#spentFuel");
  container.selectAll("*").remove();

  const width = 1100, height = 560;
  // Adjusted margins to prevent label/title overlaps
  const margin = {top: 100, right: 440, bottom: 80, left: 100};
  const iW = width - margin.left - margin.right;
  const iH = height - margin.top - margin.bottom;

  const svg = container
    .attr("viewBox", `0 0 ${width} ${height}`)
    .append("g")
    .attr("transform", `translate(${margin.left}, ${margin.top})`);

  // Title - repositioned higher
  svg.append("text")
    .attr("x", iW / 2)
    .attr("y", -60)
    .attr("text-anchor", "middle")
    .attr("font-size", "22px")
    .attr("font-weight", "800")
    .attr("fill", "#111827")
    .text("Waste Challenges: Accumulation vs End-of-Life Burden");

  // Scales
  const x = d3.scalePoint()
    .domain(nuclearData.map(d => d.year))
    .range([0, iW]);

  const ySum = d3.scaleLinear()
    .domain([50000, 85000]) // Scaled domain
    .range([iH, 0]);

  const yAnnual = d3.scaleLinear()
    .domain([0, 3000])
    .range([iH, 0]);

  // Visual Grid
  svg.append("g")
    .attr("stroke", "#f1f5f9")
    .call(d3.axisLeft(ySum).ticks(5).tickSize(-iW).tickFormat(""));

  // Bars (Annual) - Thinner and Muted
  svg.selectAll(".bar")
    .data(nuclearData)
    .enter().append("rect")
    .attr("x", d => x(d.year) - 12)
    .attr("y", d => yAnnual(d.annual))
    .attr("width", 24)
    .attr("height", d => iH - yAnnual(d.annual))
    .attr("fill", "#cbd5e1")
    .attr("opacity", 0.3)
    .attr("rx", 2);

  // Line (Cumulative) - Blue
  const line = d3.line()
    .x(d => x(d.year))
    .y(d => ySum(d.cumulative));

  svg.append("path")
    .datum(nuclearData)
    .attr("fill", "none")
    .attr("stroke", "#1e40af")
    .attr("stroke-width", 3.5)
    .attr("d", line);

  // Dots
  svg.selectAll(".dot")
    .data(nuclearData)
    .enter().append("circle")
    .attr("cx", d => x(d.year))
    .attr("cy", d => ySum(d.cumulative))
    .attr("r", 4.5)
    .attr("fill", "#1e40af")
    .attr("stroke", "white")
    .attr("stroke-width", 2);

  // Axes
  svg.append("g")
    .attr("transform", `translate(0, ${iH})`)
    .call(d3.axisBottom(x))
    .selectAll("text")
    .attr("color", "#64748b");

  svg.append("g")
    .call(d3.axisLeft(ySum).ticks(5).tickFormat(d => d.toLocaleString()))
    .selectAll("text")
    .attr("color", "#64748b");

  // Axis Labels
  svg.append("text")
    .attr("transform", "rotate(-90)")
    .attr("y", -60)
    .attr("x", -iH/2)
    .attr("text-anchor", "middle")
    .attr("fill", "#64748b")
    .attr("font-size", "12px")
    .text("Cumulative Inventory (MTU)");

  // Annotation Badge - Repositioned to avoid overlap with line
  const last = nuclearData[nuclearData.length - 1];
  const badge = svg.append("g").attr("transform", `translate(${x(last.year) - 140}, ${ySum(last.cumulative) - 60})`);
  badge.append("rect").attr("width", 120).attr("height", 36).attr("rx", 6).attr("fill", "#1e40af");
  badge.append("text").attr("x", 60).attr("y", 16).attr("text-anchor", "middle").attr("fill", "white").attr("font-size", "11px").attr("font-weight", "bold").text("79,825.1 MTU");
  badge.append("text").attr("x", 60).attr("y", 28).attr("text-anchor", "middle").attr("fill", "white").attr("font-size", "10px").text("2017 Total");

  // Warning Badge
  const warn = svg.append("g").attr("transform", "translate(10, -35)");
  warn.append("rect").attr("width", 200).attr("height", 24).attr("rx", 12).attr("fill", "#fef2f2").attr("stroke", "#fee2e2");
  warn.append("text").attr("x", 100).attr("y", 16).attr("text-anchor", "middle").attr("fill", "#b91c1c").attr("font-size", "11px").attr("font-weight", "600").text("No permanent U.S. disposal facility");

  // Right Side Information Panel
  const panel = svg.append("g").attr("transform", `translate(${iW + 60}, 0)`);
  panel.append("rect").attr("width", 340).attr("height", iH).attr("rx", 12).attr("fill", "#f8fafc").attr("stroke", "#f1f5f9");
  
  const titleMap = { "Accumulation": "Accumulation Data", "End-of-life burden": "Waste Burden", "difficulty": "Complex Handling" };
  panel.append("text").attr("x", 20).attr("y", 30).attr("font-size", "16px").attr("font-weight", "800").attr("fill", "#334155").text(titleMap[view] || "Details");

  ["nuclear", "solar", "wind"].forEach((key, i) => {
    const d = comparisonData[key];
    const card = panel.append("g").attr("transform", `translate(15, ${50 + i * 110})`);
    const isActive = (key==="nuclear" && view.includes("Accumulation")) || (key!=="nuclear" && !view.includes("Accumulation"));
    
    card.append("rect").attr("width", 310).attr("height", 100).attr("rx", 8).attr("fill", "white").attr("stroke", isActive ? d.color : "#e2e8f0").attr("stroke-width", isActive ? 2 : 1).style("filter", "drop-shadow(0 1px 2px rgb(0 0 0 / 0.05))");
    card.append("text").attr("x", 15).attr("y", 22).attr("font-size", "14px").attr("font-weight", "700").attr("fill", d.color).text(d.label);
    
    const txt = view.includes("difficulty") ? d.difficulty : d.eol;
    card.append("foreignObject").attr("x", 15).attr("y", 32).attr("width", 280).attr("height", 60)
      .append("xhtml:div").attr("class", "card-text").style("font-size", "12px").style("color", "#475569").style("line-height", "1.4").style("font-family", "Inter, sans-serif").html(txt);
  });
}

// Render Cost Chart using D3
function renderCostChart() {
  const container = d3.select("#lcoe");
  container.selectAll("*").remove();

  const width = 1100, height = 520;
  const margin = {top: 80, right: 100, bottom: 80, left: 200};
  const iW = width - margin.left - margin.right;
  const iH = height - margin.top - margin.bottom;

  const svg = container
    .attr("viewBox", `0 0 ${width} ${height}`)
    .append("g")
    .attr("transform", `translate(${margin.left}, ${margin.top})`);

  svg.append("text").attr("x", iW/2).attr("y", -45).attr("text-anchor", "middle").attr("font-size", "22px").attr("font-weight", "800").attr("fill", "#111827").text("Energy Generation Cost Comparison ($/MWh)");
  svg.append("text").attr("x", iW/2).attr("y", -20).attr("text-anchor", "middle").attr("font-size", "14px").attr("fill", "#64748b").text("Unsubsidized LCOE ranges for new generation resources");

  const x = d3.scaleLinear().domain([0, 240]).range([0, iW]);
  const y = d3.scaleBand().domain(lcoeBase.map(d => d.tech)).range([0, iH]).padding(0.4);

  // Grid
  svg.append("g").attr("stroke", "#f1f5f9").call(d3.axisBottom(x).ticks(6).tickSize(iH).tickFormat(""));

  // Cost Zone
  svg.append("rect").attr("x", x(0)).attr("y", 0).attr("width", x(90)).attr("height", iH).attr("fill", "#f0fdf4").attr("rx", 4);
  svg.append("text").attr("x", x(45)).attr("y", -10).attr("text-anchor", "middle").attr("fill", "#166534").attr("font-size", "11px").attr("font-weight", "700").text("Renewables Zone");

  // Data rows
  const rows = svg.selectAll(".row").data(lcoeBase).enter().append("g").attr("transform", d => `translate(0, ${y(d.tech)})`);

  rows.append("text").attr("x", -15).attr("y", y.bandwidth()/2 + 5).attr("text-anchor", "end").attr("font-size", "14px").attr("font-weight", "600").attr("fill", "#334155").text(d => d.tech);

  rows.append("line")
    .attr("x1", d => x(d.min))
    .attr("x2", d => x(d.max))
    .attr("y1", y.bandwidth()/2)
    .attr("y2", y.bandwidth()/2)
    .attr("stroke", d => d.tech === "U.S. Nuclear" ? "#dc2626" : "#2563eb")
    .attr("stroke-width", 16)
    .attr("stroke-linecap", "round")
    .attr("opacity", 0.9);

  rows.append("text").attr("x", d => x(d.min) - 10).attr("y", y.bandwidth()/2 + 5).attr("text-anchor", "end").attr("font-size", "12px").attr("font-weight", "bold").attr("fill", d => d.tech === "U.S. Nuclear" ? "#991b1b" : "#1e40af").text(d => "$" + d.min);
  rows.append("text").attr("x", d => x(d.max) + 10).attr("y", y.bandwidth()/2 + 5).attr("font-size", "12px").attr("font-weight", "bold").attr("fill", d => d.tech === "U.S. Nuclear" ? "#991b1b" : "#1e40af").text(d => "$" + d.max);

  rows.append("circle").attr("cx", d => x(d.mid)).attr("cy", y.bandwidth()/2).attr("r", 6).attr("fill", "white").attr("stroke", d => d.tech === "U.S. Nuclear" ? "#dc2626" : "#2563eb").attr("stroke-width", 2.5);

  svg.append("g").attr("transform", `translate(0, ${iH})`).call(d3.axisBottom(x).tickFormat(d => "$" + d));
}

// Controller Logic
function setSF(view, el) {
  d3.selectAll(".sf-btn").classed("active", false);
  d3.select(el).classed("active", true);
  renderWasteChart(view);
}

// Initialization
window.onload = function() {
  d3.select("#sf-both").on("click", function() { setSF("Accumulation", this); });
  d3.select("#sf-annual").on("click", function() { setSF("End-of-life burden", this); });
  d3.select("#sf-cum").on("click", function() { setSF("difficulty", this); });

  d3.select("#showMid").on("change", renderCostChart);
  d3.select("#showBand").on("change", renderCostChart);
  d3.select("#sortMode").on("change", renderCostChart);

  renderWasteChart();
  renderCostChart();
};

