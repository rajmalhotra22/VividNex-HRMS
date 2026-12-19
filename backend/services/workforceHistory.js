const User = require("../models/User")
const { Post, surveys } = require("../models/Engagement")
const { model } = require("mongoose")
const indiaMonth = (date) => new Date(+date + 19800000).toISOString().slice(0, 7)
async function history(metric, periods) {
  const rows = []
  if (metric === "Headcount") {
    // One service interval per employee. Do not interpolate missing dates or rehires.
    const people = User.aggregate([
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
    ]).cursor()
    const counts = periods.map(() => 0)
    let incomplete = false
    for await (const p of people) {
      const end = p.exits[0]?.completedAt
      if (
        !p.joiningDate ||
        p.exits.length > 1 ||
        (!end && (p.exits.length || !p.isActive || p.isDeleted)) ||
        (end && (p.isActive || end < p.joiningDate))
      ) {
        incomplete = true
        continue
      }
      const start = indiaMonth(p.joiningDate)
      const stop = end && indiaMonth(end)
      periods.forEach((month, i) => {
        if (start <= month && (!stop || stop > month)) counts[i]++
      })
    }
    if (incomplete)
      return {
        rows: [],
        note: "Headcount unavailable. Resolve missing or ambiguous employment dates and rehire histories before reporting.",
      }
    counts.forEach((records, i) => {
      if (records >= 5) rows.push({ group: periods[i], records })
    })
    return {
      rows,
      note: "Month-end headcount reconstructed from joining dates and completed exits. Deleted or missing history can affect coverage.",
    }
  }
  if (metric === "Reporting changes") {
    const chart = await model("ReportingChart").findOne({ key: "company" }).select("history").lean()
    const previous = new Map()
    const moved = new Map(periods.map((p) => [p, new Set()]))
    for (const link of chart?.history || []) {
      const id = String(link.employee)
      if (link.manager && previous.has(id) && previous.get(id) !== String(link.manager))
        moved.get(indiaMonth(link.at))?.add(id)
      if (link.manager) previous.set(id, String(link.manager))
    }
    for (const [group, people] of moved) if (people.size >= 5) rows.push({ group, records: people.size })
    return {
      rows,
      note: "Distinct employees changing reporting manager, excluding first assignments. This measures reporting changes only.",
    }
  }
  const responses = await Post.aggregate([
    {
      $match: {
        approved: true,
        closed: true,
        kind: { $in: surveys },
        date: { $gte: periods[0] + "-01", $lte: periods.at(-1) + "-31" },
        "voters.4": { $exists: true },
      },
    },
    { $group: { _id: { $substrBytes: ["$date", 0, 7] }, records: { $sum: { $size: "$voters" } } } },
    { $project: { _id: 0, group: "$_id", records: 1 } },
  ])
  return {
    rows: responses,
    note: "Responses to closed surveys grouped by publication month. Each survey needs five participants. People can respond to several surveys.",
  }
}
module.exports = { history, indiaMonth }
