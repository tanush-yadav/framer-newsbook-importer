# Framer Newsbook Blog Importer

A Framer plugin to import blog posts from JSON files into Framer CMS, specifically designed for the Newsbook template.

## Quick Start (No Build Required!)

The `dist/main.js` file is pre-built and ready to use. You don't need to build anything!

### Installation

1. **Download the plugin**:
   ```bash
   git clone https://github.com/yourusername/framer-newsbook-importer.git
   ```

2. **In Framer**:
   - Open your project
   - Go to **Plugins** → **Development** → **Import Plugin**
   - Select the `framer-newsbook-importer` folder
   - The plugin will appear in your Plugins menu

## Usage

### Prepare Your Content

1. Write blog posts in Markdown with frontmatter:
```markdown
---
title: Your Blog Post Title
author: Author Name
tags: [Tag1, Tag2, Tag3]
date: 2024-12-20
image: https://example.com/image.jpg
excerpt: A brief description of your post
---

# Your Blog Post Content

Your markdown content here...
```

2. Convert to Framer JSON:
```bash
node scripts/framer-build-posts.mjs ./posts ./dist/framer-posts.json
```

### Import into Framer

1. Open your Framer project
2. Navigate to CMS → Blog collection
3. Open the plugin: **Plugins** → **Newsbook Blog Importer**
4. Choose one of two import methods:
   - **File Upload**: Select your `framer-posts.json` file
   - **URL Import**: Enter a URL to your hosted JSON file

### Field Mapping

The plugin maps to these Newsbook template fields:
- **Title** → Post title
- **Name** → Author name
- **Tags** → Post tags (comma-separated or array)
- **Date** → Publication date
- **Image** → Featured image URL
- **Content** → Post body (Formatted Text/HTML)
- **Excerpt** → Post summary (optional)

### Important Notes

1. **Content Field**: You must add a "Content" field (type: Formatted Text) to your Blog collection
2. **Tags**: Can be either plain text (comma-separated) or enum/multi-select
3. **Images**: Must be absolute URLs (hosted on CDN, S3, etc.)
4. **Idempotency**: Posts with the same slug will be updated, not duplicated

## Development

To build for production:
```bash
npm run build
```

## Troubleshooting

- **No Blog collection found**: Make sure you have the Blog collection open in Framer CMS
- **Tags not importing**: Check if your Tags field is configured as text or enum
- **Images not showing**: Ensure image URLs are absolute and publicly accessible
- **Content not displaying**: Verify the Content field exists and is set to Formatted Text type