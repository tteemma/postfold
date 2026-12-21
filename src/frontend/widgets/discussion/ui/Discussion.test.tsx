import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { publish } from "@/server/comments/actions";
import type { CommentData } from "@/shared/contracts";
import { DiscussionProvider } from "../model/activity";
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
  render(
    <DiscussionProvider>
      <Discussion id={9} comments={[previous]} />
    </DiscussionProvider>,
  );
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
  expect(screen.getByRole("heading")).toHaveTextContent("1 comment");
  await user.click(submit);
  expect(publish).toHaveBeenCalledTimes(1);
  const [postId, fields] = vi.mocked(publish).mock.calls[0];
  expect(postId).toBe(9);
  expect(Object.fromEntries(fields)).toEqual(draft);

  request.resolve({ id: 501, ...draft });
  await screen.findByText("Comment posted.");
  expect(screen.getByRole("heading")).toHaveTextContent("2 comments");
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
  expect(screen.getByRole("heading")).toHaveTextContent("1 comment");

  await user.click(submit);
  expect(screen.getByRole("status")).toHaveTextContent("Comment posted.");
  expect(screen.getByText(draft.body)).toBeVisible();
});

test("sorts and filters the displayed comments while keeping the total and draft", async () => {
  const user = userEvent.setup();
  const second = { ...previous, id: 13, name: "Vera", body: "Where are you?" };
  render(
    <DiscussionProvider>
      <Discussion id={9} comments={[previous, second]} />
    </DiscussionProvider>,
  );
  const click = (name: string) =>
    user.click(screen.getByRole("button", { name }));
  await user.type(screen.getByLabelText("Comment"), "Draft");
  await click("Sort by");
  await click("Newest first Most recent comments first");
  expect(screen.getByText(second.body)).toAppearBefore(
    screen.getByText(previous.body),
  );
  await click("Newest first");
  await click("Top comments Most likes and replies first");
  expect(screen.getByText(previous.body)).toAppearBefore(
    screen.getByText(second.body),
  );
  await click("Like comment by Vera");
  expect(screen.getByText(second.body)).toAppearBefore(
    screen.getByText(previous.body),
  );
  await click("All comments");
  await click("Multiple filters…");
  await user.type(screen.getByLabelText("Search by phrase"), "WHERE");
  await user.click(screen.getByLabelText("Contains questions"));
  await click("Apply");
  expect(screen.getByRole("heading")).toHaveTextContent("2 comments");
  expect(screen.getByText(second.body)).toBeVisible();
  expect(screen.queryByText(previous.body)).toBeNull();
  await click("2 filters");
  await click("With replies");
  expect(screen.getByText("No matching comments")).toBeVisible();
  await click("Clear filters");
  expect(screen.getByText(previous.body)).toBeVisible();
  expect(screen.getByLabelText("Comment")).toHaveValue("Draft");
  await click("All comments");
  await user.keyboard("{Escape}");
  expect(screen.getByRole("button", { name: "All comments" })).toHaveFocus();
});

test("filtering keeps a reply draft and a pending reply cannot be cancelled", async () => {
  const user = userEvent.setup();
  const request = Promise.withResolvers<CommentData>();
  vi.mocked(publish).mockReturnValueOnce(request.promise);
  render(
    <DiscussionProvider>
      <Discussion id={9} compact comments={[previous]} />
    </DiscussionProvider>,
  );
  const click = (name: string) =>
    user.click(screen.getByRole("button", { name }));
  await click("Reply");
  await user.type(screen.getByLabelText("Name"), draft.name);
  await user.type(screen.getByLabelText("Email"), draft.email);
  await user.type(screen.getByLabelText("Reply"), draft.body);
  await click("All comments");
  await click("With replies");
  expect(screen.queryByRole("textbox", { name: "Reply" })).toBeNull();
  await click("Clear filters");
  expect(screen.getByLabelText("Reply")).toHaveValue(draft.body);
  await click("Post reply");
  expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  request.resolve({ ...draft, id: 501 });
  expect(await screen.findByText(draft.body)).toBeVisible();
  expect(screen.getByRole("heading")).toHaveTextContent("2 comments");
});
