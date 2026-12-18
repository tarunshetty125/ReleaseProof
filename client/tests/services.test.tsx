import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { ServiceForm } from "@/components/services/ServiceForm.js";
import { ServicesPage } from "@/pages/services/ServicesPage.js";
import { ApiClientError } from "@/api/axios.js";
import * as serviceApi from "@/api/services.api.js";
import { testService } from "./helpers/factories.js";

vi.mock("@/api/services.api.js", () => ({
  createService: vi.fn(),
  getService: vi.fn(),
  listServices: vi.fn(),
  updateService: vi.fn(),
}));

describe("service UI", () => {
  it("validates an empty service name before submitting", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(<ServiceForm submitLabel="Create service" onSubmit={submit} />);
    await user.click(screen.getByRole("button", { name: "Create service" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });

  it("submits a valid service form", async () => {
    const user = userEvent.setup();
    const submit = vi.fn().mockResolvedValue(undefined);
    render(<ServiceForm submitLabel="Create service" onSubmit={submit} />);
    await user.type(screen.getByLabelText("Service name"), "Billing API");
    await user.type(screen.getByLabelText("Description"), "Billing service");
    await user.click(screen.getByRole("button", { name: "Create service" }));
    expect(submit).toHaveBeenCalledWith({ name: "Billing API", description: "Billing service" });
  });

  it("renders API-backed services and an empty state", async () => {
    vi.mocked(serviceApi.listServices).mockResolvedValueOnce({
      data: [testService],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1, hasNext: false, hasPrevious: false },
    });
    const { unmount } = render(
      <MemoryRouter>
        <ServicesPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Billing API")).toBeInTheDocument();
    unmount();

    vi.mocked(serviceApi.listServices).mockResolvedValueOnce({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0, hasNext: false, hasPrevious: false },
    });
    render(
      <MemoryRouter>
        <ServicesPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("No services yet")).toBeInTheDocument();
  });

  it("renders an API error state with retry", async () => {
    vi.mocked(serviceApi.listServices).mockRejectedValue(
      new ApiClientError("NETWORK_ERROR", "Unavailable"),
    );
    render(
      <MemoryRouter>
        <ServicesPage />
      </MemoryRouter>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load this content");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
