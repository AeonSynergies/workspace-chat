import { BaseEmbed } from "./BaseEmbed";

/**
 * Full-tab embed mode: mounts into a container and fills 100% width/height,
 * meant for the host app to place inside its own full-page tab/route. See
 * BaseEmbed.ts for the mounting-strategy rationale shared by all three
 * embed modes.
 */
export class EmbedTab extends BaseEmbed {
  mount(target: HTMLElement | string): void {
    const container = this.resolveTarget(target);
    this.root.style.width = "100%";
    this.root.style.height = "100%";
    this.root.style.borderRadius = "0";
    this.applyTheme();
    this.renderContent();
    container.appendChild(this.root);
  }
}
