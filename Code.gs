// =============================================================
// Juniper & Grain: the sheet's doors
//   doGet                  -> the Menu tab as JSON (default)
//   doGet  ?type=reviews   -> the Reviews tab as JSON (newest first)
//   doPost                 -> adds one new row to the Reviews tab
//
// Sheet setup: add a tab named "Reviews" with this header row:
//   Date | Name | Rating | Comment | How heard
//
// After pasting, save, then Deploy > Manage deployments > edit (pencil)
// > Version: New version > Deploy. The /exec address stays the same.
// =============================================================

function doGet(e) {
  if (e && e.parameter && e.parameter.type === "reviews") {
    return getReviews();
  }
  return getMenu();
}

// ---------- Menu (your original code, moved into a function) ----------
function getMenu() {
  const sheet = SpreadsheetApp.getActive().getSheetByName("Menu");
  const rows = sheet.getDataRange().getValues();

  // Row 1 (index 0) holds the keys: category, name, description...
  const keys = rows[0];

  let menu = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];

    // Skip a row with no name.
    if (row[1] === "") {
      continue;
    }

    let item = {};
    for (let k = 0; k < keys.length; k++) {
      item[keys[k]] = row[k];
    }

    // Turn "vegan, gluten-free" into ["vegan", "gluten-free"].
    if (item.tags === "") {
      item.tags = [];
    } else {
      item.tags = item.tags.split(", ");
    }

    menu.push(item);
  }

  return sendJSON(menu);
}

// ---------- Reviews ----------
function getReviews() {
  const sheet = SpreadsheetApp.getActive().getSheetByName("Reviews");
  const rows = sheet.getDataRange().getDisplayValues();

  let reviews = [];

  for (let r = 1; r < rows.length; r++) {
    if (rows[r][1] === "") {
      continue;
    }
    reviews.push({
      date: rows[r][0],
      name: rows[r][1],
      rating: Number(rows[r][2]),
      comment: rows[r][3],
      howHeard: rows[r][4] || ""
    });
  }

  // Newest review first.
  reviews.reverse();

  return sendJSON(reviews);
}

function doPost(e) {
  const review = JSON.parse(e.postData.contents);

  // Don't trust the page: check the review here too.
  const rating = Number(review.rating);
  if (!review.name || !review.comment || !(rating >= 1 && rating <= 5)) {
    return sendJSON({ result: "error", message: "Name, 1-5 stars, and a comment are required." });
  }

  const sheet = SpreadsheetApp.getActive().getSheetByName("Reviews");
  const howHeard = String(review.howHeard || "").trim();
  if (!howHeard) {
    return sendJSON({ result: "error", message: "How did you hear about us? is required." });
  }
  if (sheet.getRange(1, 5).getValue() === "") {
    sheet.getRange(1, 5).setValue("How heard");
  }

  // One new row: Date | Name | Rating | Comment | How heard
  sheet.appendRow([
    new Date(),
    String(review.name).slice(0, 40),
    rating,
    String(review.comment).slice(0, 300),
    howHeard.slice(0, 80)
  ]);

  return sendJSON({ result: "success" });
}

// Turns an object or array into a JSON answer for the page.
function sendJSON(data) {
  const output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}
