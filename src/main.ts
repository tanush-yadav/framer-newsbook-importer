/**
 * Newsbook Blog Importer Plugin for Framer
 * 
 * This plugin imports blog posts from JSON files into the Framer CMS
 * specifically for the Newsbook template structure.
 */

// Define the shape of imported blog posts
type BlogPost = {
  id: string;
  slug: string;
  Title: string;
  Name?: string;        // Author name
  Tags?: string[];      // Tags array
  Date?: string;        // ISO date string
  Image?: string;       // Image URL
  ContentHTML?: string; // HTML content for Formatted Text field
  Excerpt?: string;     // Short description
  LinearID?: string;    // Linear issue tracking
};

type ImportPayload = {
  collection?: string;
  items: BlogPost[];
  generated?: string;
  source?: string;
};

// Initialize the plugin UI
framer.showUI({
  title: "Newsbook Blog Importer",
  width: 500,
  height: 400
});

// Create the UI
document.body.innerHTML = `
  <style>
    body {
      margin: 0;
      padding: 20px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 14px;
      color: #333;
    }
    h2 {
      margin: 0 0 10px 0;
      font-size: 18px;
      font-weight: 600;
    }
    .info {
      background: #f5f5f5;
      padding: 12px;
      border-radius: 6px;
      margin-bottom: 20px;
      line-height: 1.5;
    }
    .file-input {
      margin: 20px 0;
    }
    input[type="file"] {
      width: 100%;
      padding: 10px;
      border: 2px dashed #ddd;
      border-radius: 6px;
      cursor: pointer;
    }
    input[type="file"]:hover {
      border-color: #0099ff;
    }
    .url-section {
      margin: 20px 0;
      padding-top: 20px;
      border-top: 1px solid #eee;
    }
    input[type="url"] {
      width: 100%;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 6px;
      margin-bottom: 10px;
    }
    button {
      background: #0099ff;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 500;
    }
    button:hover {
      background: #0088ee;
    }
    button:disabled {
      background: #ccc;
      cursor: not-allowed;
    }
    .status {
      margin-top: 20px;
      padding: 12px;
      border-radius: 6px;
      white-space: pre-wrap;
      font-family: "SF Mono", Monaco, monospace;
      font-size: 12px;
      max-height: 150px;
      overflow-y: auto;
    }
    .status.success {
      background: #e6ffed;
      color: #00703c;
      border: 1px solid #00703c33;
    }
    .status.error {
      background: #ffebe9;
      color: #c30000;
      border: 1px solid #c3000033;
    }
    .status.info {
      background: #e6f4ff;
      color: #0055cc;
      border: 1px solid #0055cc33;
    }
  </style>

  <div>
    <h2>Import Blog Posts to CMS</h2>
    
    <div class="info">
      <strong>Before importing:</strong><br>
      1. Ensure your <em>Blog</em> collection has a <strong>Content</strong> field (Formatted Text)<br>
      2. Prepare your posts using <code>framer-build-posts.mjs</code><br>
      3. Import via file upload or URL
    </div>

    <div class="file-input">
      <label><strong>Option 1: Upload JSON file</strong></label>
      <input id="file" type="file" accept="application/json" />
    </div>

    <div class="url-section">
      <label><strong>Option 2: Import from URL</strong></label>
      <input id="url" type="url" placeholder="https://example.com/framer-posts.json" />
      <button id="fetch-btn">Fetch from URL</button>
    </div>

    <div id="status"></div>
  </div>
`;

// Helper function to log status
function logStatus(message: string, type: "info" | "success" | "error" = "info") {
  const statusEl = document.getElementById("status")!;
  statusEl.className = `status ${type}`;
  statusEl.textContent = (statusEl.textContent ? statusEl.textContent + "\n" : "") + message;
  statusEl.scrollTop = statusEl.scrollHeight;
}

// File upload handler
(document.getElementById("file") as HTMLInputElement).addEventListener("change", async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  
  logStatus(`📄 Reading file: ${file.name}`, "info");
  
  try {
    const text = await file.text();
    const payload = JSON.parse(text) as ImportPayload;
    await importIntoFramer(payload);
  } catch (err: any) {
    logStatus(`❌ Error: ${err?.message || String(err)}`, "error");
  }
});

// URL fetch handler
document.getElementById("fetch-btn")?.addEventListener("click", async () => {
  const urlInput = document.getElementById("url") as HTMLInputElement;
  const url = urlInput.value.trim();
  
  if (!url) {
    logStatus("❌ Please enter a URL", "error");
    return;
  }
  
  const button = document.getElementById("fetch-btn") as HTMLButtonElement;
  button.disabled = true;
  logStatus(`🌐 Fetching from: ${url}`, "info");
  
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const payload = await response.json() as ImportPayload;
    await importIntoFramer(payload);
  } catch (err: any) {
    logStatus(`❌ Error: ${err?.message || String(err)}`, "error");
  } finally {
    button.disabled = false;
  }
});

// Main import function
async function importIntoFramer(payload: ImportPayload) {
  logStatus(`📦 Found ${payload.items.length} posts to import`, "info");
  
  // Find the Blog collection
  const collections = await framer.getCollections();
  const collectionName = (payload.collection || "Blog").toLowerCase();
  
  let blogCollection = collections.find(c => 
    c.name.toLowerCase() === collectionName
  );
  
  if (!blogCollection) {
    // Fall back to active collection
    blogCollection = await framer.getActiveCollection();
    if (!blogCollection) {
      throw new Error("No Blog collection found. Please open your Blog collection in the CMS.");
    }
    logStatus(`⚠️ Using active collection: ${blogCollection.name}`, "info");
  } else {
    logStatus(`✅ Found collection: ${blogCollection.name}`, "success");
  }
  
  // Get field mappings
  const fields = await blogCollection.getFields();
  const fieldMap = new Map<string, any>();
  
  // Map field names (case-insensitive)
  const fieldNames = ["Title", "Name", "Tags", "Date", "Image", "Content", "Excerpt"];
  for (const name of fieldNames) {
    const field = fields.find(f => f.name.toLowerCase() === name.toLowerCase());
    if (field) {
      fieldMap.set(name, field);
      logStatus(`  Field mapped: ${name} → ${field.name}`, "info");
    }
  }
  
  // Check for required fields
  if (!fieldMap.has("Title")) {
    throw new Error("Required field 'Title' not found in collection");
  }
  
  // Handle Tags field type detection
  const tagsField = fieldMap.get("Tags");
  let tagOptions: string[] | null = null;
  
  if (tagsField && (tagsField as any).type === "enum") {
    // Extract available enum options
    tagOptions = ((tagsField as any).options || []).map((opt: any) => 
      (opt.value ?? opt.name ?? "").toString()
    );
    logStatus(`  Tags field is enum with ${tagOptions.length} options`, "info");
  }
  
  // Import each post
  let successCount = 0;
  let errorCount = 0;
  
  for (const post of payload.items) {
    try {
      const fieldData: Record<string, any> = {};
      
      // Map Title (required)
      if (fieldMap.has("Title")) {
        fieldData[fieldMap.get("Title").id] = { 
          type: "string", 
          value: post.Title 
        };
      }
      
      // Map Name (Author)
      if (fieldMap.has("Name") && post.Name) {
        fieldData[fieldMap.get("Name").id] = { 
          type: "string", 
          value: post.Name 
        };
      }
      
      // Map Tags
      if (fieldMap.has("Tags") && post.Tags && post.Tags.length > 0) {
        let tagsValue: string | string[] = post.Tags;
        
        if (tagOptions) {
          // Filter to only allowed enum values
          const validTags = post.Tags.filter(tag => 
            tagOptions!.some(opt => 
              opt.toLowerCase() === tag.toLowerCase()
            )
          );
          
          if (validTags.length !== post.Tags.length) {
            const skipped = post.Tags.filter(t => !validTags.includes(t));
            logStatus(`  ⚠️ Skipped unknown tags for "${post.Title}": ${skipped.join(", ")}`, "info");
          }
          
          tagsValue = validTags;
        } else {
          // Plain text field - join as comma-separated
          tagsValue = post.Tags.join(", ");
        }
        
        fieldData[fieldMap.get("Tags").id] = Array.isArray(tagsValue)
          ? { type: "list", value: tagsValue }
          : { type: "string", value: tagsValue };
      }
      
      // Map Date
      if (fieldMap.has("Date") && post.Date) {
        fieldData[fieldMap.get("Date").id] = { 
          type: "date", 
          value: new Date(post.Date).toISOString() 
        };
      }
      
      // Map Image
      if (fieldMap.has("Image") && post.Image) {
        fieldData[fieldMap.get("Image").id] = { 
          type: "image", 
          value: post.Image 
        };
      }
      
      // Map Content (HTML)
      if (fieldMap.has("Content") && post.ContentHTML) {
        fieldData[fieldMap.get("Content").id] = { 
          type: "formattedText", 
          value: post.ContentHTML 
        };
      }
      
      // Map Excerpt
      if (fieldMap.has("Excerpt") && post.Excerpt) {
        fieldData[fieldMap.get("Excerpt").id] = { 
          type: "string", 
          value: post.Excerpt 
        };
      }
      
      // Add item to collection
      await blogCollection.addItems([{
        id: post.id,           // Use slug as stable ID
        slug: post.slug,        // URL slug
        fieldData
      }]);
      
      successCount++;
      logStatus(`  ✅ Imported: ${post.Title}`, "success");
      
    } catch (err: any) {
      errorCount++;
      logStatus(`  ❌ Failed to import "${post.Title}": ${err?.message}`, "error");
    }
  }
  
  // Final summary
  logStatus(
    `\n🎉 Import complete!\n  ✅ Success: ${successCount}\n  ❌ Errors: ${errorCount}`,
    successCount > 0 ? "success" : "error"
  );
}