import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { publish } from "@/server/comments/actions";
import type { CommentData } from "@/shared/contracts";
import { Discussion } from "./Discussion";

vi.mock("@/server/comments/actions", () => ({ publish: vi.fn() }));

const previous = {
  id: 12,
  name: "Alice",
  email: "alice@example.org",
  body: "Previous comment",
};
const draft = { name: "Bob", email: "bob@example.org", body: "New comment" };

beforeEach(() => {
  vi.mocked(publish).mockReset();
});

async function compose() {
  const user = userEvent.setup();
  render(<Discussion id={9} comments={[previous]} />);
  const name = screen.getByLabelText("Name");
  const email = screen.getByLabelText("Email");
  const body = screen.getByLabelText("Comment");
  const submit = screen.getByRole("button", { name: "Post comment" });
  await user.type(name, draft.name);
  await user.type(email, draft.email);
  await user.type(body, draft.body);
  return { user, name, email, body, submit };
}

test("sends the draft once and waits for confirmation before showing it", async () => {
  const request = Promise.withResolvers<CommentData>();
  vi.mocked(publish).mockReturnValueOnce(request.promise);
  const { user, name, email, body, submit } = await compose();
  await user.click(submit);

  expect(submit).toBeDisabled();
  expect(body).toBeDisabled();
  expect(screen.queryByText(draft.body)).not.toBeInTheDocument();
  expect(screen.getByRole("heading")).toHaveTextContent("Comments 1");
  await user.click(submit);
  expect(publish).toHaveBeenCalledTimes(1);
  const [postId, fields] = vi.mocked(publish).mock.calls[0];
  expect(postId).toBe(9);
  expect(Object.fromEntries(fields)).toEqual(draft);

  request.resolve({ id: 501, ...draft });
  await screen.findByText("Comment posted.");
  expect(screen.getByRole("heading")).toHaveTextContent("Comments 2");
  expect(screen.getByText(draft.body)).toAppearBefore(
    screen.getByText(previous.body),
  );
  for (const field of [name, email, body]) expect(field).toHaveValue("");
  expect(submit).toBeEnabled();
});

test("keeps the draft after a failed action and permits retry", async () => {
  vi.mocked(publish)
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce({ id: 501, ...draft });
  const { user, name, email, body, submit } = await compose();
  await user.click(submit);
  expect(screen.getByRole("status")).toHaveTextContent("Could not post");
  expect(name).toHaveValue(draft.name);
  expect(email).toHaveValue(draft.email);
  expect(body).toHaveValue(draft.body);
  expect(screen.getByRole("heading")).toHaveTextContent("Comments 1");

  await user.click(submit);
  expect(screen.getByRole("status")).toHaveTextContent("Comment posted.");
  expect(screen.getByText(draft.body)).toBeVisible();
});
