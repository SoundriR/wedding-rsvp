"use client";

import { Button, Container, Paper, PasswordInput, TextInput, Title } from "@mantine/core";
import { isEmail, isNotEmpty, useForm } from "@mantine/form";
import { useState } from "react";
import { login } from "./actions";
import { LoginFormData } from "./types";

const LoginForm = () => {
  const [message, setMessage] = useState("");

  const form = useForm<LoginFormData>({
    initialValues: {
      email: "",
      password: "",
    },
    validate: {
      email: isEmail("Inserisci un indirizzo email valido."),
      password: isNotEmpty("Inserisci la password."),
    },
  });

  const handleSubmit = async (formData: LoginFormData) => {
    const result = await login(formData);
    if (result === "ok") window.location.assign("/guestList");
    else setMessage(result === "denied" ? "Accesso negato." : "Email o password non valide.");
  };

  return (
    <>
      <Container size={420} pos="relative" pt="lg">
        <Title
          style={{
            fontFamily: "var(--font-interface)",
            fontWeight: 900,
            textAlign: "center",
          }}
        >
          Area amministrativa
        </Title>

        <Paper withBorder shadow="md" p={30} mt={30} radius="md">
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <TextInput
              label="Email"
              autoComplete="username"
              required
              {...form.getInputProps("email")}
            />
            <PasswordInput
              label="Password"
              autoComplete="current-password"
              required
              mt="md"
              {...form.getInputProps("password")}
            />

            {message && <p role="alert">{message}</p>}
            <Button fullWidth mt="xl" type="submit">
              Accedi
            </Button>
          </form>
        </Paper>
      </Container>
    </>
  );
};

export default LoginForm;
