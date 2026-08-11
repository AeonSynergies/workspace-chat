import { BaseEmbed } from "./BaseEmbed";

const EXPANDED_WIDTH = 360;
const EXPANDED_HEIGHT = 560;
const COLLAPSED_SIZE = 56;

/**
 * Floating widget embed mode: a fixed-position, collapsible, draggable
 * floating widget. Collapsed = a small round button with a badge/icon;
 * expanded = a 360x560px floating panel. See BaseEmbed.ts for the mounting
 * strategy rationale shared by all three embed modes.
 *
 * Drag implementation: pointer events on the header (used as the drag
 * handle). Once dragged, position switches from the fixed `bottom`/`right`
 * anchor to explicit `left`/`top` px coordinates, clearing `bottom`/`right`
 * so the widget stays wherever the user left it instead of snapping back.
 */
export class EmbedWidget extends BaseEmbed {
  private expanded = false;
  private dragging = false;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private hasBeenDragged = false;
  private collapsedButton: HTMLDivElement;

  constructor(deps: ConstructorParameters<typeof BaseEmbed>[0]) {
    super(deps);

    this.root.style.position = "fixed";
    this.root.style.bottom = "16px";
    this.root.style.right = "16px";
    this.root.style.width = `${EXPANDED_WIDTH}px`;
    this.root.style.height = `${EXPANDED_HEIGHT}px`;
    this.root.style.zIndex = "2147483000";
    this.root.style.boxShadow = "0 8px 24px rgba(0,0,0,0.18)";
    this.root.style.display = "none"; // starts collapsed

    // Drag handle affordance + collapse control live in the header.
    this.header.style.cursor = "grab";
    this.header.style.userSelect = "none";

    const collapseBtn = document.createElement("button");
    collapseBtn.type = "button";
    collapseBtn.textContent = "−"; // minus sign
    collapseBtn.setAttribute("aria-label", "Collapse Workspace Chat widget");
    Object.assign(collapseBtn.style, {
      border: "none",
      background: "transparent",
      color: "#ffffff",
      fontSize: "16px",
      lineHeight: "1",
      cursor: "pointer",
      padding: "2px 6px",
    } as CSSStyleDeclaration);
    collapseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.collapse();
    });
    this.header.appendChild(collapseBtn);

    this.header.addEventListener("pointerdown", this.onPointerDown);

    // Collapsed state: a small round button with a chat icon.
    this.collapsedButton = document.createElement("div");
    this.collapsedButton.setAttribute("role", "button");
    this.collapsedButton.setAttribute("aria-label", "Open Workspace Chat");
    Object.assign(this.collapsedButton.style, {
      position: "fixed",
      bottom: "16px",
      right: "16px",
      width: `${COLLAPSED_SIZE}px`,
      height: `${COLLAPSED_SIZE}px`,
      borderRadius: "50%",
      background: "var(--wcsdk-brand-primary, #1558D0)",
      color: "#ffffff",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "22px",
      cursor: "pointer",
      boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
      zIndex: "2147483000",
    } as CSSStyleDeclaration);
    this.collapsedButton.textContent = "\u{1F4AC}"; // speech balloon
    this.collapsedButton.addEventListener("click", () => this.expand());
  }

  mount(target: HTMLElement | string): void {
    // `target` is accepted for API symmetry with EmbedPanel/EmbedTab, but a
    // floating widget conventionally mounts to the document body regardless
    // of what container was passed, since it's meant to float above the
    // whole page rather than live inside a specific layout slot.
    void target;
    this.applyTheme();
    this.renderContent();
    document.body.appendChild(this.collapsedButton);
    document.body.appendChild(this.root);
  }

  refresh(): void {
    super.refresh();
  }

  expand(): void {
    this.expanded = true;
    this.collapsedButton.style.display = "none";
    this.root.style.display = "flex";
  }

  collapse(): void {
    this.expanded = false;
    this.root.style.display = "none";
    this.collapsedButton.style.display = "flex";
  }

  isExpanded(): boolean {
    return this.expanded;
  }

  destroy(): void {
    this.header.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    this.collapsedButton.remove();
    super.destroy();
  }

  private onPointerDown = (e: PointerEvent): void => {
    // Ignore drags started on the collapse button itself.
    if (e.target instanceof HTMLElement && e.target.tagName === "BUTTON") return;

    this.dragging = true;
    const rect = this.root.getBoundingClientRect();
    this.dragOffsetX = e.clientX - rect.left;
    this.dragOffsetY = e.clientY - rect.top;
    this.header.style.cursor = "grabbing";
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragging) return;

    if (!this.hasBeenDragged) {
      // First move: switch from the fixed bottom/right anchor to explicit
      // left/top so the widget doesn't snap back on subsequent renders.
      this.hasBeenDragged = true;
      this.root.style.bottom = "";
      this.root.style.right = "";
    }

    const maxLeft = window.innerWidth - this.root.offsetWidth;
    const maxTop = window.innerHeight - this.root.offsetHeight;
    const left = Math.min(Math.max(0, e.clientX - this.dragOffsetX), Math.max(0, maxLeft));
    const top = Math.min(Math.max(0, e.clientY - this.dragOffsetY), Math.max(0, maxTop));

    this.root.style.left = `${left}px`;
    this.root.style.top = `${top}px`;
  };

  private onPointerUp = (): void => {
    this.dragging = false;
    this.header.style.cursor = "grab";
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
  };
}
