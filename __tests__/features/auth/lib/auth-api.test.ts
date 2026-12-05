/** @jest-environment node */

import { login } from "@/features/auth/login/services/login-service";
import { register } from "@/features/auth/register/services/register-service";

const user = {
  id: "user-1",
  firstName: "Ada",
  lastName: "Okafor",
  email: "ada@example.test",
};
const credentials = { email: user.email, password: "Str0ng!TestPassword" };

afterEach(() => jest.restoreAllMocks());

it("submits login to the backend and gives the UI the returned identity without the token", async () => {
  const fetchSpy = jest.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({ user: { id: "user-1", firstName: "Ada", name: "Ada Okafor", initials: "AO", avatarUrl: null }, expiresAt: Date.now() + 900_000 }),
  );

  const result = await login({ ...credentials, rememberMe: true });

  expect(fetchSpy).toHaveBeenCalledWith("/api/v1/auth/login", expect.objectContaining({
    method: "POST",
    body: JSON.stringify(credentials),
  }));
  expect(result).toEqual({
    user: { id: "user-1", firstName: "Ada", name: "Ada Okafor", initials: "AO", avatarUrl: null },
    expiresAt: expect.any(Number),
  });
});

it("maps invalid credentials and rejects a malformed success response", async () => {
  jest.spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(Response.json({}, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ user }));

  await expect(login({ ...credentials, rememberMe: false })).rejects.toThrow("Incorrect email or password.");
  await expect(login({ ...credentials, rememberMe: false })).rejects.toThrow("Unable to log in.");
});

it("sends the strict registration payload and handles duplicate email", async () => {
  const fetchSpy = jest.spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(Response.json(user, { status: 201 }))
    .mockResolvedValueOnce(Response.json({}, { status: 409 }));
  const input = { firstName: user.firstName, lastName: user.lastName, ...credentials };

  await expect(register({ ...input, acceptedTerms: true })).resolves.toEqual({ userId: user.id });
  expect(fetchSpy).toHaveBeenCalledWith("/api/v1/auth/register", expect.objectContaining({
    method: "POST",
    body: JSON.stringify(input),
  }));
  await expect(register({ ...input, acceptedTerms: true })).rejects.toThrow("An account already exists");
});
