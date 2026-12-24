import { describe, expect, it } from "vitest";
import { PUBLIC_TEMPLATES } from "@regularcv/templates";
import { resolveGallerySelection } from "../components/gallery-step.js";

describe("gallery selection under filters", () => {
  it("does not select an excluded layout when filters have no matches", () => {
    const plain = PUBLIC_TEMPLATES.find((template) => template.id === "plain");
    expect(plain).toBeDefined();

    const noMatches = PUBLIC_TEMPLATES.filter(
      (template) => template.kind === "game" && template.area === "Plain",
    );
    expect(noMatches).toHaveLength(0);

    const result = resolveGallerySelection(noMatches, plain!.id);

    expect(result.selected).toBeNull();
    expect(result.filteredIndex).toBe(-1);
  });

  it("restores the prior selection after filters are cleared", () => {
    const plain = PUBLIC_TEMPLATES.find((template) => template.id === "plain");
    expect(plain).toBeDefined();

    const result = resolveGallerySelection(PUBLIC_TEMPLATES, plain!.id);

    expect(result.selected?.id).toBe("plain");
    expect(result.filteredIndex).toBe(PUBLIC_TEMPLATES.findIndex((template) => template.id === "plain"));
  });
});
