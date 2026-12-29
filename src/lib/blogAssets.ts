import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";

import blog11 from "../content/blog/blog-1-1.jpg";
import blog12 from "../content/blog/blog-1-2.jpg";
import blog2 from "../content/blog/blog-2.jpg";
import blog3 from "../content/blog/blog-3.jpg";
import blog41 from "../content/blog/blog-4.1.jpg";
import blog4 from "../content/blog/blog-4.jpg";
import blog51 from "../content/blog/blog-5.1.jpg";
import blog52 from "../content/blog/blog-5.2.jpg";
import blog61 from "../content/blog/blog-6-1.png";
import blog8 from "../content/blog/blog-8.png";
import blog91 from "../content/blog/blog-9-1.png";
import blog92 from "../content/blog/blog-9-2.png";
import blog93 from "../content/blog/blog-9-3.jpg";
import blog94 from "../content/blog/blog-9-4.png";
import blog101 from "../content/blog/blog-10-1.png";
import blog11Hero from "../content/blog/blog-11.png";
import blog12Hero from "../content/blog/blog-12.png";
import blog14Hero from "../content/blog/blog-14.png";
import favicon192 from "../content/blog/favicon-192.png";
import scriptParsingTheatreSubtitles from "../content/blog/script-parsing-theatre-subtitles.png";
import blog131 from "../content/blog/blog-13-1.png";
import blog132 from "../content/blog/blog-13-2.png";
import blog15Hero from "../content/blog/blog-15.png";
import blog16Hero from "../content/blog/blog-16.png";
import blog17Hero from "../content/blog/blog-17.png";
import blog18Hero from "../content/blog/blog-18.jpeg";
import blog19Hero from "../content/blog/blog-19.png";
import blog19AsmCockpit from "../content/blog/blog-19-asm-cockpit.png";
import blog20Hero from "../content/blog/blog-20.png";
import blog201 from "../content/blog/blog-20-1.png";
import blog202 from "../content/blog/blog-20-2.png";
import blog203 from "../content/blog/blog-20-3.jpg";
import blog21Hero from "../content/blog/blog-21.png";
import blog21MacbethSourceExcerpt from "../content/blog/blog-21-macbeth-source-excerpt.png";
import blog21CaptionEditor from "../content/blog/blog-21-accessibility-caption-editor.webp";
import blog22Pavilion from "../content/blog/blog-22-pavilion.jpg";
import blog22PavilionAudience from "../content/blog/blog-22-pavilion-audience.jpg";
import blog22TelescopeGathering from "../content/blog/blog-22-telescope-gathering.jpg";
import blog22Speaker from "../content/blog/blog-22-speaker.jpg";
import blog22LiveCaptions from "../content/blog/blog-22-live-captions.jpg";
import blog22Conversation from "../content/blog/blog-22-conversation.jpg";
import blog23Hero from "../content/blog/blog-23.png";
import blog23MacSettings from "../content/blog/blog-23-cue-for-mac-settings.png";
import blog23ProductFamily from "../content/blog/blog-23-product-family.png";
import blog23IosInput from "../content/blog/blog-23-live-ios-input.jpg";
import blog24Hero from "../content/blog/blog-24.png";
import blog24LanguageAccess from "../content/blog/blog-24-language-access-infographic.png";
import blog25Hero from "../content/blog/blog-25.png";
import blog25ByLine from "../content/blog/blog-25-stenotype-by-line.png";
import blog26Hero from "../content/blog/blog-26.png";
import blog26Handoff from "../content/blog/blog-26-team-handoff.png";
import blog26Concurrent from "../content/blog/blog-26-concurrent-edit.png";
import blog26Approval from "../content/blog/blog-26-translation-approval.png";
import blog26Connected from "../content/blog/blog-26-collaboration-connected.png";
import blog26Actions from "../content/blog/blog-26-editor-actions.png";
import blog26Discussion from "../content/blog/blog-26-line-discussion.png";
import blog27Hero from "../content/blog/blog-27.png";
import blog27ScriptEntryPaths from "../content/blog/blog-27-script-entry-paths.png";
import blog27ExcelImportCheck from "../content/blog/blog-27-excel-import-check.png";
import blog27MacShowControl from "../content/blog/blog-27-mac-show-control.png";
import blog27CueStationConsole from "../content/blog/blog-27-cue-station-console.png";
import blog27PrepareCuesForQlab from "../content/blog/blog-27-prepare-cues-for-qlab.png";
import blog27QlabGroupAnatomy from "../content/blog/blog-27-qlab-group-anatomy.png";
import blog27QlabUpdateFlow from "../content/blog/blog-27-qlab-update-flow.png";
import blog28Workflows from "../content/blog/blog-28-pockitle-workflows.png";
import blog29Talkback from "../content/blog/blog-29-talkback.png";
import blog29Audience from "../content/blog/blog-29-audience.png";
import blog30CueSplitting from "../content/blog/blog-30-cue-splitting.png";
import blog30Contrast from "../content/blog/blog-30-projection-contrast.png";
import blog30Workflow from "../content/blog/blog-30-script-to-projection.png";
import accessibilityCaptionEditor from "../assets/product-updates/v260923-01-accessibility-caption-editor.png";

const BLOG_IMAGES: Record<string, ImageMetadata> = {
  "blog-1-1.jpg": blog11,
  "blog-1-2.jpg": blog12,
  "blog-2.jpg": blog2,
  "blog-3.jpg": blog3,
  "blog-4.1.jpg": blog41,
  "blog-4.jpg": blog4,
  "blog-5.1.jpg": blog51,
  "blog-5.2.jpg": blog52,
  "blog-6-1.png": blog61,
  "blog-8.png": blog8,
  "blog-9-1.png": blog91,
  "blog-9-2.png": blog92,
  "blog-9-3.jpg": blog93,
  "blog-9-4.png": blog94,
  "blog-10-1.png": blog101,
  "blog-11.png": blog11Hero,
  "blog-12.png": blog12Hero,
  "blog-14.png": blog14Hero,
  "blog-13-1.png": blog131,
  "blog-13-2.png": blog132,
  "blog-15.png": blog15Hero,
  "blog-16.png": blog16Hero,
  "blog-17.png": blog17Hero,
  "blog-18.jpeg": blog18Hero,
  "blog-19.png": blog19Hero,
  "blog-19-asm-cockpit.png": blog19AsmCockpit,
  "blog-20.png": blog20Hero,
  "blog-20-1.png": blog201,
  "blog-20-2.png": blog202,
  "blog-20-3.jpg": blog203,
  "blog-21.png": blog21Hero,
  "blog-21-macbeth-source-excerpt.png": blog21MacbethSourceExcerpt,
  // Some editions still use the legacy GIF filename for this animation.
  "blog-21-accessibility-caption-editor.gif": blog21CaptionEditor,
  "blog-22-pavilion.jpg": blog22Pavilion,
  "blog-22-pavilion-audience.jpg": blog22PavilionAudience,
  "blog-22-telescope-gathering.jpg": blog22TelescopeGathering,
  "blog-22-speaker.jpg": blog22Speaker,
  "blog-22-live-captions.jpg": blog22LiveCaptions,
  "blog-22-conversation.jpg": blog22Conversation,
  "blog-23.png": blog23Hero,
  "blog-23-cue-for-mac-settings.png": blog23MacSettings,
  "blog-23-product-family.png": blog23ProductFamily,
  "blog-23-live-ios-input.jpg": blog23IosInput,
  "blog-24.png": blog24Hero,
  "blog-24-language-access-infographic.png": blog24LanguageAccess,
  "blog-25.png": blog25Hero,
  "blog-25-stenotype-by-line.png": blog25ByLine,
  "blog-26.png": blog26Hero,
  "blog-26-team-handoff.png": blog26Handoff,
  "blog-26-concurrent-edit.png": blog26Concurrent,
  "blog-26-translation-approval.png": blog26Approval,
  "blog-26-collaboration-connected.png": blog26Connected,
  "blog-26-editor-actions.png": blog26Actions,
  "blog-26-line-discussion.png": blog26Discussion,
  "blog-27.png": blog27Hero,
  "blog-27-script-entry-paths.png": blog27ScriptEntryPaths,
  "blog-27-excel-import-check.png": blog27ExcelImportCheck,
  "blog-27-mac-show-control.png": blog27MacShowControl,
  "blog-27-cue-station-console.png": blog27CueStationConsole,
  "blog-27-prepare-cues-for-qlab.png": blog27PrepareCuesForQlab,
  "blog-27-qlab-group-anatomy.png": blog27QlabGroupAnatomy,
  "blog-27-qlab-update-flow.png": blog27QlabUpdateFlow,
  "blog-28-pockitle-workflows.png": blog28Workflows,
  "blog-29-talkback.png": blog29Talkback,
  "blog-29-audience.png": blog29Audience,
  "blog-30-cue-splitting.png": blog30CueSplitting,
  "blog-30-projection-contrast.png": blog30Contrast,
  "blog-30-script-to-projection.png": blog30Workflow,
  "favicon-192.png": favicon192,
  "script-parsing-theatre-subtitles.png": scriptParsingTheatreSubtitles,
  "v260923-01-accessibility-caption-editor.png": accessibilityCaptionEditor,
};

function normalizeBlogImageSource(src?: string | null): string | null {
  if (!src) {
    return null;
  }

  const trimmed = src.trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
    return null;
  }

  return trimmed.replace(/^\.?\//, "");
}

export function resolveBlogImage(src?: string | null): ImageMetadata | undefined {
  const normalized = normalizeBlogImageSource(src);
  return normalized ? BLOG_IMAGES[normalized] : undefined;
}

export function resolveBlogImageUrl(src?: string | null): string | undefined {
  return resolveBlogImage(src)?.src;
}

export async function rewriteLocalizedBlogImageReferences(markdown: string): Promise<string> {
  const importedImages = new Map<string, string>();
  let rewritten = markdown.replace(
    /^[ \t]*import\s+([A-Za-z_$][\w$]*)\s+from\s+["'](\.\/[^"']+\.(?:avif|gif|jpe?g|png|webp))["'];?[ \t]*(?:\r?\n){1,2}/gim,
    (_match, variableName: string, imageSource: string) => {
      const imageUrl = resolveBlogImageUrl(imageSource);
      if (imageUrl) {
        importedImages.set(variableName, imageUrl);
      }
      return "";
    },
  );

  rewritten = rewritten.replace(
    /src=\{([A-Za-z_$][\w$]*)\.src\}/g,
    (match, variableName: string) => {
      const imageUrl = importedImages.get(variableName);
      return imageUrl ? `src="${imageUrl}"` : match;
    },
  );

  rewritten = rewritten.replace(
    /(!\[[^\]]*\]\()(\.\/[^)\s]+\.(?:avif|gif|jpe?g|png|webp))(\))/gi,
    (match, prefix: string, imageSource: string, suffix: string) => {
      const imageUrl = resolveBlogImageUrl(imageSource);
      return imageUrl ? `${prefix}${imageUrl}${suffix}` : match;
    },
  );

  rewritten = rewritten.replace(
    /(<img\b[^>]*\bsrc=)(["'])(\.\/[^"']+\.(?:avif|gif|jpe?g|png|webp))\2/gi,
    (match, prefix: string, quote: string, imageSource: string) => {
      const imageUrl = resolveBlogImageUrl(imageSource);
      return imageUrl ? `${prefix}${quote}${imageUrl}${quote}` : match;
    },
  );

  // Localized Markdown bypasses Astro's Markdown image renderer. Only transform
  // registered still images, preserving the original dimensions and animation.
  for (const image of Object.values(BLOG_IMAGES)) {
    if (image.format !== "png" || !rewritten.includes(image.src)) continue;
    const optimized = await getImage({ src: image, format: "webp", quality: 85 });
    rewritten = rewritten.replaceAll(image.src, optimized.src);
  }
  return rewritten;
}
