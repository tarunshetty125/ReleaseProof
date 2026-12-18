import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { ReleaseForm } from "@/components/releases/ReleaseForm.js";
import { ReleaseTable } from "@/components/releases/ReleaseTable.js";
import { testRelease, testService } from "./helpers/factories.js";

describe("release UI", () => {
  it("submits a valid create-release form", async () => {
    const user = userEvent.setup();
    const submit = vi.fn().mockResolvedValue(undefined);
    render(<ReleaseForm services={[testService]} onSubmit={submit} />);
    await user.click(screen.getByRole("button", { name: "Create release" }));
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({
        serviceId: testService.id,
        version: "1.4.0",
        environment: "staging",
      }),
    );
  });

  it("rejects an invalid expected health status", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(<ReleaseForm services={[testService]} onSubmit={submit} />);
    const status = screen.getByLabelText("Expected health status");
    await user.clear(status);
    await user.type(status, "500");
    await user.click(screen.getByRole("button", { name: "Create release" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });

  it("renders real readiness status and latest-run metadata", () => {
    render(
      <MemoryRouter>
        <ReleaseTable releases={[testRelease]} />
      </MemoryRouter>,
    );
    expect(screen.getByText("Unverified")).toBeInTheDocument();
    expect(screen.getByText("No runs")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "1.4.0" })).toHaveAttribute(
      "href",
      `/releases/${testRelease.id}`,
    );
  });
});
