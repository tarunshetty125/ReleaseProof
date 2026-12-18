import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthProvider } from "@/context/AuthContext.js";
import { LoginPage } from "@/pages/auth/LoginPage.js";
import { ProtectedRoute } from "@/routes/ProtectedRoute.js";
import * as authApi from "@/api/auth.api.js";
import { testUser } from "./helpers/factories.js";

vi.mock("@/api/auth.api.js", () => ({
  login: vi.fn(),
  logout: vi.fn(),
  me: vi.fn(),
  register: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(authApi.me).mockRejectedValue(new Error("unauthenticated"));
});

describe("authentication UI", () => {
  it("validates credentials before calling the API", async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>,
    );
    await user.type(screen.getByLabelText("Email"), "invalid");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it("logs in with valid credentials", async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockResolvedValue(testUser);
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>,
    );
    await user.type(screen.getByLabelText("Email"), testUser.email);
    await user.type(screen.getByLabelText("Password"), "StrongDemoPass123");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(authApi.login).toHaveBeenCalledWith({
      email: testUser.email,
      password: "StrongDemoPass123",
    });
  });

  it("restores a valid session before rendering protected content", async () => {
    vi.mocked(authApi.me).mockResolvedValue(testUser);
    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: <ProtectedRoute />,
          children: [{ path: "protected", element: <p>Protected content</p> }],
        },
        { path: "/login", element: <p>Login page</p> },
      ],
      { initialEntries: ["/protected"] },
    );
    render(
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>,
    );
    expect(await screen.findByText("Protected content")).toBeInTheDocument();
  });

  it("redirects an expired session to login", async () => {
    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: <ProtectedRoute />,
          children: [{ path: "protected", element: <p>Protected content</p> }],
        },
        { path: "/login", element: <p>Login page</p> },
      ],
      { initialEntries: ["/protected"] },
    );
    render(
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>,
    );
    expect(await screen.findByText("Login page")).toBeInTheDocument();
  });
});
