import { Form, View } from "../components/Workspace"
import { useData, save } from "../services/workspace"
import api from "../services/api"
import toast from "react-hot-toast"
const topics = [
  "Meri chutti balance",
  "My attendance",
  "My payslips",
  "Upcoming holidays",
  "My upcoming shifts",
  "My expense claims",
  "My tasks",
  "Training",
  "My documents",
  "Policy",
  "Onboarding",
  "Helpdesk tickets",
]
// Render a small text-only Markdown subset. External links and embedded HTML stay inert.
function Answer({ text }) {
  return (
    <div>
      {text.split("\n").map((line, i) => {
        const parts = line.replace(/^[-*] /, "• ").split(/(\*\*[^*]+\*\*)/g)
        return (
          <p key={i}>
            {parts.map((part, k) => (k % 2 ? <strong key={k}>{part.slice(2, -2)}</strong> : part))}
          </p>
        )
      })}
    </div>
  )
}
export default function Assistant({ navigate }) {
  const { data, error, reload } = useData("/assistant")
  const intent = data?.messages.at(-1)?.intent
  const balance = useData(intent === "leave" ? "/leaves/balance" : null)
  const destination = {
    expense: "Expenses",
    roster: "Rosters",
    document: "Documents",
    training: "Learning",
    attendance: "Attendance",
    payroll: "Payroll",
    task: "Tasks",
    holiday: "Calendar",
  }[intent]
  return (
    <View title="VividAI · HR assistant" error={error}>
      {data && (
        <>
          <div className="panel">
            <p>
              Ask about your own workspace. The last 20 exchanges are saved to your account. Keep
              passwords and bank details out of chat. Policy answers refresh when you reopen the
              conversation.
            </p>
            <div className="row">
              {topics.map((question) => (
                <button key={question} onClick={() => save("/assistant", { question }, reload)}>
                  {question}
                </button>
              ))}
            </div>
            <Form fields={[["question", "Your question"]]} path="/assistant" label="Ask" done={reload} />
            <button
              disabled={!data.messages.length}
              onClick={async () => {
                if (confirm("Clear your saved conversation?")) {
                  try {
                    await api.delete("/assistant")
                    reload()
                  } catch {
                    toast.error("Could not clear history")
                  }
                }
              }}
            >
              Clear history
            </button>
          </div>
          {destination && <button onClick={() => navigate(destination)}>Open {destination}</button>}
          {intent === "ticket" && (
            <details className="panel">
              <summary>Draft a helpdesk ticket</summary>
              <Form
                path="/helpdesk"
                fields={[
                  ["category", "Category", ["HR", "IT", "Payroll", "Confidential", "Other"]],
                  ["description", "Description", "textarea"],
                  ["priority", "Priority", ["Normal", "High", "Urgent"]],
                ]}

                label="Submit ticket"
                confirm="Create this ticket?"
                done={() => navigate("Helpdesk")}
              />
            </details>
          )}
          {intent === "leave" && (
            <details className="panel">
              <summary>Draft leave</summary>
              {balance.error && <p role="alert">{balance.error}</p>}
              {balance.data?.balances.length ? (
                <Form
                  path="/leaves/apply"
                  fields={[
                    ["leaveType", "Type", balance.data.balances.map((b) => b.type)],
                    ["portion", "Portion", ["Full", "Morning", "Afternoon"]],
                    ["startDate", "From", "date"],
                    ["endDate", "To", "date"],
                    ["reason", "Reason"],
                  ]}
                  label="Submit leave request"
                  confirm="Send this leave request for review?"
                  done={() => navigate("Leave Management")}
                />
              ) : (
                !balance.error && (
                  <p role="status">
                    {balance.data ? "No leave types configured." : "Loading leave types…"}
                  </p>
                )
              )}
            </details>
          )}
          {[...data.messages].reverse().map((m) => (
            <article className="panel break-words" key={m._id}>
              <h2>{m.question}</h2>
              <Answer text={m.reply} />
              <div className="row">
                {m.mode}
                <button
                  onClick={() =>
                    navigator.clipboard
                      .writeText(m.reply)
                      .catch(() => toast.error("Copy permission required"))
                  }
                >
                  Copy
                </button>
              </div>
            </article>
          ))}
        </>
      )}
    </View>
  )
}
