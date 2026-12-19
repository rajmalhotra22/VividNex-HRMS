// Count only members present at the start. Exclude ambiguous service histories.
async function attrition(filter, from, to) {
  const start = new Date(from + "T00:00:00+05:30")
  const end = new Date(Date.parse(to + "T00:00:00+05:30") + 86400000)
  const rows = await require("../models/User")
    .aggregate([
      { $match: { ...filter, joiningDate: { $type: "date", $lt: start } } },
      {
        $lookup: {
          from: require("../models/Offboarding").collection.name,
          localField: "_id",
          foreignField: "employee",
          pipeline: [{ $match: { status: "Completed" } }, { $project: { completedAt: 1 } }],
          as: "exits",
        },
      },
      { $set: { exit: { $first: "$exits.completedAt" } } },
      {
        $match: {
          $or: [
            { "exits.0": { $exists: false }, isActive: true, isDeleted: { $ne: true } },
            { "exits.1": { $exists: false }, exit: { $gte: start } },
          ],
        },
      },
      {
        $group: {
          _id: "$department",
          people: { $sum: 1 },
          records: {
            $sum: { $cond: [{ $and: [{ $gte: ["$exit", start] }, { $lt: ["$exit", end] }] }, 1, 0] },
          },
        },
      },
      {
        $match: {
          records: { $gte: 5 },
          _id: { $nin: [null, ""] },
          $expr: { $gte: [{ $subtract: ["$people", "$records"] }, 5] },
        },
      },
      {
        $project: {
          _id: 0,
          group: "$_id",
          people: 1,
          records: 1,
          total: { $round: [{ $multiply: [100, { $divide: ["$records", "$people"] }] }, 2] },
          average: { $round: [{ $divide: ["$records", "$people"] }, 4] },
        },
      },
    ])
    .option({ maxTimeMS: 15000 })
  return {
    label: "Opening cohort attrition · total % · records are completed exits · average is fraction",
    rows,
  }
}
async function engagement(from, to) {
  const { Post, surveys } = require("../models/Engagement")
  const rows = await Post.aggregate([
    {
      $match: {
        approved: true,
        closed: true,
        kind: { $in: surveys },
        date: { $gte: from, $lte: to },
        "voters.4": { $exists: true },
      },
    },
    { $sort: { date: 1, _id: 1 } },
    {
      $project: {
        _id: 0,
        group: {
          $concat: ["$date", " · ", "$kind", " · ", { $substrBytes: [{ $toString: "$_id" }, 16, 8] }],
        },
        people: { $size: "$voters" },
        records: { $size: "$voters" },
        total: 1,
        average: { $round: [{ $divide: ["$total", { $size: "$voters" }] }, 2] },
      },
    },
  ])
  return { label: "Closed surveys by publication date · score points and mean per response", rows }
}
module.exports = { attrition, engagement }
