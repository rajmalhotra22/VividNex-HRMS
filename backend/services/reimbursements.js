const mongoose = require("mongoose")
const Payroll = require("../models/Payroll")
const Expense = require("../models/Expense")
const { requireValue, text, same } = require("./workspace")

// Reimbursements stay separate from salary and statutory components.
async function reserve(claim, user, month, release) {
  requireValue(
    !same(claim.employee, user._id) && claim.status === "Approved",
    "Cannot change this claim",
    403,
  )
  requireValue(Boolean(claim.payroll) === release, "Refresh this claim", 409)
  await mongoose.connection.transaction(async (session) => {
    const filter = release ? { _id: claim.payroll } : { month: text(month, 7) }
    const pay = await Payroll.findOne({
      ...filter,
      employee: claim.employee,
      reviewRequired: true,
      status: "Pending",
      approvedAt: null,
    }).session(session)
    requireValue(pay, "Choose an unlocked payroll for this employee", 409)
    if (!release) {
      const conflict = await Expense.exists({
        fingerprint: claim.fingerprint,
        $or: [{ payroll: { $ne: null } }, { status: "Reimbursed" }],
      }).session(session)
      requireValue(!conflict, "A matching claim is already linked or reimbursed", 409)
    }
    const paise = (pay.reimbursementPaise || 0) + (release ? -claim.paise : claim.paise)
    requireValue(Number.isSafeInteger(paise) && paise >= 0, "Invalid claim total", 409)
    const action = (release ? "Removed from " : "Included in ") + pay.month
    await Payroll.updateOne(
      { _id: pay._id },
      {
        $set: { reimbursementPaise: paise, lastEditor: user._id },
        $push: { auditLog: { action: action + " · " + claim.paise + " paise", performedBy: user._id } },
      },
      { session },
    )
    const updated = await Expense.updateOne(
      { _id: claim._id, __v: claim.__v, status: "Approved", payroll: claim.payroll || null },
      {
        $inc: { __v: 1 },
        $set: {
          payroll: release ? null : pay._id,
          payrollMonth: release ? "" : pay.month,
          ...(!release && { reservation: claim.fingerprint }),
        },
        ...(release && { $unset: { reservation: 1 } }),
        $push: { history: { action, author: user.name } },
      },
      { session },
    )
    requireValue(updated.modifiedCount, "Claim changed during review", 409)
  })
}

async function reconcile(payroll, user, session) {
  const claims = await Expense.find({ payroll: payroll._id, status: "Approved" }).session(session)
  requireValue(
    claims.reduce((sum, c) => sum + c.paise, 0) === (payroll.reimbursementPaise || 0),
    "Review reimbursement totals",
    409,
  )
  for (const claim of claims) {
    requireValue(same(claim.employee, payroll.employee), "Employee mismatch", 409)
    claim.status = "Reimbursed"
    claim.reference = "PAYROLL-" + payroll._id + "-" + claim._id
    claim.history.push({ action: "Recorded with payroll " + payroll.month, author: user.name })
    await claim.save({ session })
  }
}
module.exports = { reserve, reconcile }
