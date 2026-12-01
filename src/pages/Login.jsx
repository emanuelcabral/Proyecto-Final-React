import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Row, Col, Card, Form, Button, Alert, Spinner } from "react-bootstrap";
import { Helmet } from "react-helmet-async";
import styled from "styled-components";
import { FaLeaf, FaLock, FaUserPlus } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";

const AuthCard = styled(Card)`
  border: none;
  border-radius: 14px;
  box-shadow: 0 8px 24px rgba(45, 74, 62, 0.12);
`;

const SpinnerVerdeClaro = styled(Spinner)`
  color: #81c784 !important;
`;

export default function Login() {
  const [esRegistro, setEsRegistro] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim();

    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    try {
      setCargando(true);
      if (esRegistro) {
        await register(cleanEmail, password);
      } else {
        await login(cleanEmail, password);
      }
      navigate("/admin");
    } catch (err) {
      console.error("Error de autenticación en Firebase:", err);

      switch (err?.code) {
        case "auth/email-already-in-use":
          setError("Ese correo ya está registrado. Intenta iniciar sesión.");
          break;
        case "auth/invalid-credential":
        case "auth/user-not-found":
        case "auth/wrong-password":
          setError("Correo o contraseña incorrectos.");
          break;
        case "auth/operation-not-allowed":
          setError(
            "El método Correo electrónico/Contraseña está desactivado en Firebase Console (Authentication > Sign-in method)."
          );
          break;
        case "auth/weak-password":
          setError("La contraseña es muy débil. Usa al menos 6 caracteres.");
          break;
        case "auth/invalid-email":
          setError("El formato del correo electrónico no es válido.");
          break;
        case "auth/network-request-failed":
          setError("Error de red al conectar con Firebase. Revisa tu conexión o bloqueadores.");
          break;
        default:
          setError(
            `No se pudo completar la autenticación (${err?.code || "error desconocido"}). Revisa la consola del navegador.`
          );
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>{esRegistro ? "Crear cuenta" : "Iniciar sesión"} | Vivero Malva</title>
        <meta
          name="description"
          content="Accede a tu cuenta de Vivero Malva para gestionar el catálogo de plantas y productos."
        />
        <meta
          name="keywords"
          content="Vivero Malva, iniciar sesión, crear cuenta, registro, administración, plantas, vivero"
        />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <Container className="py-5">
        <Row className="justify-content-center">
          <Col xs={12} sm={10} md={6} lg={5}>
            <AuthCard className="p-4">
              <Card.Body>
                <div className="text-center mb-4">
                  <FaLeaf size={36} color="#2d4a3e" />
                  <h2 className="h4 mt-2 fw-bold text-success">
                    {esRegistro ? "Crear cuenta" : "Iniciar sesión"}
                  </h2>
                  <p className="text-muted small">
                    {esRegistro
                      ? "Regístrate para administrar el catálogo de Vivero Malva"
                      : "Ingresa para acceder al panel de administración"}
                  </p>
                </div>

                {error && <Alert variant="danger">{error}</Alert>}

                <Form onSubmit={handleSubmit}>
                  <Form.Group className="mb-3" controlId="authEmail">
                    <Form.Label>Correo electrónico</Form.Label>
                    <Form.Control
                      type="email"
                      placeholder="ejemplo@viveromalva.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </Form.Group>

                  <Form.Group className="mb-4" controlId="authPassword">
                    <Form.Label>Contraseña</Form.Label>
                    <Form.Control
                      type="password"
                      placeholder="Mínimo 6 caracteres"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </Form.Group>

                  <Button
                    type="submit"
                    variant="success"
                    className="w-100 d-flex align-items-center justify-content-center gap-2"
                    disabled={cargando}
                  >
                    {cargando ? (
                      <>
                        <SpinnerVerdeClaro size="sm" animation="border" />
                        <span>{esRegistro ? "Creando cuenta..." : "Ingresando..."}</span>
                      </>
                    ) : esRegistro ? (
                      <>
                        <FaUserPlus /> Registrarme
                      </>
                    ) : (
                      <>
                        <FaLock /> Ingresar
                      </>
                    )}
                  </Button>
                </Form>

                <div className="text-center mt-3">
                  <Button
                    variant="link"
                    className="text-decoration-none text-black small"
                    onClick={() => {
                      setEsRegistro(!esRegistro);
                      setError("");
                    }}
                  >
                    {esRegistro
                      ? "¿Ya tienes cuenta? Inicia sesión aquí"
                      : "¿No tienes cuenta? Regístrate gratis"}
                  </Button>
                </div>
              </Card.Body>
            </AuthCard>
          </Col>
        </Row>
      </Container>
    </>
  );
}