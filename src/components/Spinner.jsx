export default function Spinner({ texto = "Ingresando..." }) {
  return (
    <div className="spinner-box" role="status" aria-live="polite">
      <span className="spinner-circle spinner-circle--verde" aria-hidden="true" />
      <span className="spinner-texto">{texto}</span>
    </div>
  );
}