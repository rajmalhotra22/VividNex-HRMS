// Current department cohorts only. Reliable historical transfer dates are unavailable.
async function monthlyRates(department, periods) {
  const source = require("../models/User")
    .aggregate([
      { $match: { department } },
      {
        $lookup: {
          from: require("../models/Offboarding").collection.name,
          localField: "_id",
          foreignField: "employee",
          pipeline: [{ $match: { status: "Completed" } }, { $project: { completedAt: 1 } }],
          as: "exits",
        },
      },
      { $project: { joiningDate: 1, isActive: 1, isDeleted: 1, exits: 1 } },
    ])
    .option({ maxTimeMS: 15000 })
    .cursor()
  const bins = periods.map((group) => ({ group, people: 0, exits: 0 }))
  const { indiaMonth } = require("./workforceHistory")
  let incomplete = false
  for await (const row of source) {
    const end = row.exits[0]?.completedAt
    if (
      !(row.joiningDate instanceof Date) ||
      row.exits.length > 1 ||
      (end
        ? !(end instanceof Date) || row.isActive || end < row.joiningDate
        : row.exits.length || !row.isActive || row.isDeleted)
    ) {
      incomplete = true
      continue
    }
    const start = indiaMonth(row.joiningDate)
    const stop = end && indiaMonth(end)
    for (const bin of bins) {
      if (start >= bin.group || (stop && stop < bin.group)) continue
      bin.people++
      if (stop === bin.group) bin.exits++
    }
  }
  if (incomplete)
    return { rows: [], note: "Ambiguous service or exit dates prevent a reliable estimate." }
  return {
    rows: bins
      .filter((b) => b.exits >= 5 && b.people - b.exits >= 5)
      .map((b) => ({ ...b, records: +((100 * b.exits) / b.people).toFixed(2) })),
    note: "Monthly percentage of the opening workforce with a completed exit. Current department assignments are used throughout. Transfers can distort history. Months require at least five exits and five remaining employees.",
  }
}
module.exports = { monthlyRates }
