import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Bot, ChevronDown, Send, User } from "lucide-react";
import { apiFetch } from "../lib/api";

interface AssistantResponse {
  pregunta: string;
  sql_generado: string;
  total_filas: number;
  resultados: Array<Record<string, unknown>>;
  interpretacion: string;
}

interface Message {
  id: number;
  kind: "user" | "assistant";
  text: string;
  response?: AssistantResponse;
  unsupported?: boolean;
}

export default function AssistantPage() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent | KeyboardEvent) => {
    event.preventDefault();
    const text = question.trim();
    if (!text || loading) return;

    setError("");
    setQuestion("");
    setMessages((current) => [...current, { id: Date.now(), kind: "user", text }]);
    setLoading(true);
    try {
      const response = await apiFetch("/api/text-to-sql", {
        method: "POST",
        body: JSON.stringify({ pregunta: text }),
      }) as AssistantResponse;
      setMessages((current) => [
        ...current,
        { id: Date.now() + 1, kind: "assistant", text: "Consulta completada.", response },
      ]);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "No fue posible consultar el asistente.";
      const unsupported = message.includes("vistas operativas autorizadas");
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          kind: "assistant",
          text: unsupported ? "No puedo responder esa pregunta con la información operativa autorizada." : message,
          unsupported,
        },
      ]);
      setError(unsupported ? "" : message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submit(event);
    }
  };

  return (
    <div>
      <section className="page-heading"><div><p>Inteligencia operativa</p><h1>Asistente IA</h1></div></section>
      <section className="assistant-panel">
        <div className="assistant-status"><Bot size={22} /><div><strong>Consultas operativas</strong><p>Pregunta en español sobre stock, órdenes activas o consumo de materiales.</p></div></div>
        <div className="assistant-messages" aria-live="polite">
          {messages.length === 0 && <div className="empty-state">Todavía no hay consultas. Prueba con: “¿Qué materiales tienen stock crítico?”</div>}
          {messages.map((message) => (
            <article className={`assistant-message ${message.kind}`} key={message.id}>
              <div className="message-icon">{message.kind === "user" ? <User size={16} /> : <Bot size={16} />}</div>
              <div className="message-body">
                <strong>{message.kind === "user" ? "Tú" : "Asistente"}</strong>
                <p>{message.text}</p>
                {message.unsupported && <span className="unsupported-label">Pregunta no compatible con las vistas autorizadas</span>}
                {message.response && <AssistantResult response={message.response} />}
              </div>
            </article>
          ))}
          {loading && <div className="assistant-loading"><Bot size={16} /> Qwen está consultando y analizando los resultados...</div>}
        </div>
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={submit} className="assistant-form">
          <label htmlFor="question">Pregunta en español</label>
          <textarea id="question" value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={handleKeyDown} placeholder="Ejemplo: ¿Qué materiales están por debajo del stock mínimo?" disabled={loading} />
          <button className="primary-button" type="submit" disabled={!question.trim() || loading}><Send size={18} /> {loading ? "Consultando..." : "Consultar"}</button>
        </form>
      </section>
    </div>
  );
}

function AssistantResult({ response }: { response: AssistantResponse }) {
  const columns = response.resultados.length ? Object.keys(response.resultados[0]) : [];
  return (
    <div className="assistant-result">
      <section className="ai-analysis" aria-label="Análisis de IA">
        <h3>Análisis de IA</h3>
        <p>{response.interpretacion || "No fue posible generar el análisis de IA. Los resultados de la consulta siguen disponibles."}</p>
      </section>
      <details>
        <summary><ChevronDown size={16} /> SQL generado</summary>
        <pre>{response.sql_generado}</pre>
      </details>
      <strong>{response.total_filas} resultado{response.total_filas === 1 ? "" : "s"}</strong>
      {!response.resultados.length && <div className="result-empty">La consulta no devolvió resultados.</div>}
      {!!response.resultados.length && (
        <div className="table-wrap">
          <table>
            <thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
            <tbody>{response.resultados.map((row, index) => <tr key={index}>{columns.map((column) => <td key={column}>{String(row[column] ?? "-")}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
