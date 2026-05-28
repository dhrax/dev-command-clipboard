import { dom } from "./dom.js";
import type { Snippet } from "../shared/snippet-types.js";

export function openEditor(snippet?: Snippet): void {
  dom.editorPanel.classList.remove("hidden");
  dom.formTitle.textContent = snippet ? "Edit snippet" : "New snippet";
  dom.deleteFromFormButton.classList.toggle("hidden", !snippet);
  dom.snippetId.value = snippet?.id ?? "";
  dom.titleInput.value = snippet?.title ?? "";
  dom.contentInput.value = snippet?.content ?? "";
  dom.categoryInput.value = snippet?.category ?? "";
  dom.tagsInput.value = snippet?.tags.join(", ") ?? "";
  dom.aliasesInput.value = snippet?.aliases.join(", ") ?? "";
  dom.descriptionInput.value = snippet?.description ?? "";
  dom.favoriteInput.checked = snippet?.favorite ?? false;
  dom.titleInput.focus();
}

export function closeEditor(): void {
  dom.editorPanel.classList.add("hidden");
  dom.snippetForm.reset();
  dom.snippetId.value = "";
}
