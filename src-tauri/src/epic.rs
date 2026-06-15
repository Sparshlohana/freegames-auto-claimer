//! Epic Games platform integration.
//!
//! Scanning uses Epic's public "freeGamesPromotions" backend (no auth required).
//! Login / session validation / claiming are driven through a native Tauri
//! WebviewWindow that shares the application's persistent web context, so the
//! user signs in once (handling captcha / 2FA themselves) and the session cookie
//! survives restarts. No passwords are ever stored by FreeLoot.

use std::time::Duration;

use serde::Serialize;
use serde_json::Value;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

const PROMOTIONS_URL: &str = "https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US";
const STORE_BASE: &str = "https://store.epicgames.com/en-US/p/";
const ACCOUNT_URL: &str = "https://www.epicgames.com/account/personal";
const LOGIN_URL: &str = "https://www.epicgames.com/id/login?redirectUrl=https%3A%2F%2Fwww.epicgames.com%2Faccount%2Fpersonal";
const LOGOUT_URL: &str =
    "https://www.epicgames.com/id/logout?redirectUrl=https%3A%2F%2Fwww.epicgames.com";

/// A free game discovered on the Epic Games Store.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Game {
    /// Stable Epic offer id.
    pub id: String,
    /// Epic catalog namespace (sandbox id) needed to build the purchase offer.
    pub namespace: String,
    /// Offer id used in the purchase flow (same as `id` for catalog offers).
    pub offer_id: String,
    pub title: String,
    pub description: String,
    pub cover_image: String,
    /// Pre-formatted original price, e.g. "$19.99".
    pub original_price: String,
    pub currency: String,
    /// ISO-8601 giveaway end date, when known.
    pub expires_at: Option<String>,
    pub store_url: String,
    /// Always "available" from a scan; the UI reconciles claimed/owned state.
    pub status: String,
}

/// Outcome of a single claim attempt.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClaimResult {
    pub offer_id: String,
    /// "claimed" | "owned" | "manual" | "failed".
    pub status: String,
    pub message: String,
}

/// Flatten an error and its `source` chain into one readable line.
fn err_chain(e: &dyn std::error::Error) -> String {
    let mut parts = vec![e.to_string()];
    let mut src = e.source();
    while let Some(s) = src {
        parts.push(s.to_string());
        src = s.source();
    }
    parts.join(" → ")
}

fn str_at<'a>(v: &'a Value, path: &[&str]) -> Option<&'a str> {
    let mut cur = v;
    for key in path {
        cur = cur.get(key)?;
    }
    cur.as_str()
}

/// Returns true when the element has an active promotion that makes it free now.
fn active_free_promo(element: &Value) -> Option<String> {
    let offers = element
        .get("promotions")?
        .get("promotionalOffers")?
        .as_array()?;
    for group in offers {
        let inner = group.get("promotionalOffers")?.as_array()?;
        for offer in inner {
            let pct = offer
                .get("discountSetting")
                .and_then(|d| d.get("discountPercentage"))
                .and_then(|p| p.as_f64())
                .unwrap_or(100.0);
            if pct == 0.0 {
                return offer
                    .get("endDate")
                    .and_then(|e| e.as_str())
                    .map(|s| s.to_string())
                    .or(Some(String::new()));
            }
        }
    }
    None
}

fn pick_cover(element: &Value) -> String {
    let preferred = [
        "OfferImageWide",
        "DieselStoreFrontWide",
        "Featured",
        "OfferImageTall",
        "Thumbnail",
    ];
    let images = element.get("keyImages").and_then(|i| i.as_array());
    if let Some(images) = images {
        for want in preferred {
            for img in images {
                if img.get("type").and_then(|t| t.as_str()) == Some(want) {
                    if let Some(url) = img.get("url").and_then(|u| u.as_str()) {
                        return url.to_string();
                    }
                }
            }
        }
        if let Some(url) = images
            .first()
            .and_then(|i| i.get("url"))
            .and_then(|u| u.as_str())
        {
            return url.to_string();
        }
    }
    String::new()
}

fn build_store_url(element: &Value) -> String {
    let slug = element
        .get("catalogNs")
        .and_then(|c| c.get("mappings"))
        .and_then(|m| m.as_array())
        .and_then(|arr| arr.first())
        .and_then(|m| m.get("pageSlug"))
        .and_then(|s| s.as_str())
        .or_else(|| str_at(element, &["productSlug"]))
        .or_else(|| {
            element
                .get("offerMappings")
                .and_then(|m| m.as_array())
                .and_then(|arr| arr.first())
                .and_then(|m| m.get("pageSlug"))
                .and_then(|s| s.as_str())
        })
        .or_else(|| str_at(element, &["urlSlug"]))
        .unwrap_or("");
    format!("{STORE_BASE}{slug}")
}

/// Fetch and filter the currently-free games from Epic's public promotions API.
#[tauri::command]
pub async fn scan_games() -> Result<Vec<Game>, String> {
    let body: Value = reqwest::Client::new()
        .get(PROMOTIONS_URL)
        .header("User-Agent", "FreeLoot/1.0")
        .send()
        .await
        .map_err(|e| format!("Epic request failed: {}", err_chain(&e)))?
        .json()
        .await
        .map_err(|e| format!("Failed to parse Epic response: {e}"))?;

    let elements = body
        .get("data")
        .and_then(|d| d.get("Catalog"))
        .and_then(|c| c.get("searchStore"))
        .and_then(|s| s.get("elements"))
        .and_then(|e| e.as_array())
        .ok_or_else(|| "Unexpected Epic response shape".to_string())?;

    let mut games = Vec::new();
    for el in elements {
        let Some(expires_at) = active_free_promo(el) else {
            continue;
        };
        let discount_price = el
            .get("price")
            .and_then(|p| p.get("totalPrice"))
            .and_then(|t| t.get("discountPrice"))
            .and_then(|d| d.as_i64())
            .unwrap_or(-1);
        // Only fully-free (price 0) promotions qualify.
        if discount_price != 0 {
            continue;
        }

        let original_price = str_at(el, &["price", "totalPrice", "fmtPrice", "originalPrice"])
            .unwrap_or("Free")
            .to_string();
        let currency = str_at(el, &["price", "totalPrice", "currencyCode"])
            .unwrap_or("USD")
            .to_string();
        let id = str_at(el, &["id"]).unwrap_or_default().to_string();

        games.push(Game {
            offer_id: id.clone(),
            id,
            namespace: str_at(el, &["namespace"]).unwrap_or_default().to_string(),
            title: str_at(el, &["title"]).unwrap_or("Untitled").to_string(),
            description: str_at(el, &["description"]).unwrap_or_default().to_string(),
            cover_image: pick_cover(el),
            original_price,
            currency,
            expires_at: if expires_at.is_empty() {
                None
            } else {
                Some(expires_at)
            },
            store_url: build_store_url(el),
            status: "available".to_string(),
        });
    }

    Ok(games)
}

/// Open the Epic login page in a dedicated window. The shared web context keeps
/// the resulting session cookie; an `epic:connected` event fires once the page
/// redirects to the authenticated account view.
#[tauri::command]
pub async fn connect_epic(app: AppHandle) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("epic-login") {
        let _ = existing.set_focus();
        return Ok(());
    }
    let url = LOGIN_URL.parse().map_err(|_| "Bad login URL".to_string())?;
    let handle = app.clone();
    WebviewWindowBuilder::new(&app, "epic-login", WebviewUrl::External(url))
        .title("Connect Epic Account")
        .inner_size(540.0, 760.0)
        .on_page_load(move |window, payload| {
            let current = payload.url().as_str().to_string();
            if current.contains("/account") {
                let _ = handle.emit("epic:connected", true);
                let _ = window.close();
            }
        })
        .build()
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Open a hidden window against the account page and infer validity from whether
/// Epic keeps us on `/account` or bounces us to `/id/login`.
#[tauri::command]
pub async fn validate_session(app: AppHandle) -> Result<bool, String> {
    if let Some(win) = app.get_webview_window("epic-validate") {
        let _ = win.close();
    }
    let url = ACCOUNT_URL
        .parse()
        .map_err(|_| "Bad account URL".to_string())?;
    let window = WebviewWindowBuilder::new(&app, "epic-validate", WebviewUrl::External(url))
        .visible(false)
        .build()
        .map_err(|e| e.to_string())?;

    tokio::time::sleep(Duration::from_secs(6)).await;

    let final_url = window
        .url()
        .map(|u| u.as_str().to_string())
        .unwrap_or_default();
    let _ = window.close();

    let valid = final_url.contains("/account") && !final_url.contains("/login");
    let _ = app.emit("epic:validated", valid);
    Ok(valid)
}

/// Log out of Epic in the shared web context, clearing the session cookie.
#[tauri::command]
pub async fn disconnect_epic(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("epic-logout") {
        let _ = win.close();
    }
    let url = LOGOUT_URL
        .parse()
        .map_err(|_| "Bad logout URL".to_string())?;
    let window = WebviewWindowBuilder::new(&app, "epic-logout", WebviewUrl::External(url))
        .visible(false)
        .build()
        .map_err(|e| e.to_string())?;
    tokio::time::sleep(Duration::from_secs(4)).await;
    let _ = window.close();
    let _ = app.emit("epic:disconnected", true);
    Ok(())
}

const AUTO_CLAIM_SCRIPT: &str = r#"
(function () {
  const labels = ['place order', 'get', 'i agree', 'continue', 'accept'];
  let tries = 0;
  const timer = setInterval(() => {
    tries++;
    const buttons = Array.from(document.querySelectorAll('button'));
    for (const btn of buttons) {
      const text = (btn.textContent || '').trim().toLowerCase();
      if (labels.some((l) => text === l || text.startsWith(l))) {
        if (!btn.disabled) { btn.click(); }
      }
    }
    if (tries > 12) clearInterval(timer);
  }, 1500);
})();
"#;

/// Open the purchase flow for a single offer in the authenticated context and
/// attempt to click through the (free) order. Returns "claimed" when Epic
/// navigates away from the purchase page, otherwise "manual" so the user can
/// finish any captcha / confirmation themselves.
#[tauri::command]
pub async fn claim_game(
    app: AppHandle,
    namespace: String,
    offer_id: String,
) -> Result<ClaimResult, String> {
    let label = "epic-claim";
    if let Some(win) = app.get_webview_window(label) {
        let _ = win.close();
    }
    let purchase = format!(
        "https://www.epicgames.com/store/purchase?offers=1-{namespace}-{offer_id}&showNavigation=true"
    );
    let url = purchase
        .parse()
        .map_err(|_| "Bad purchase URL".to_string())?;
    let window = WebviewWindowBuilder::new(&app, label, WebviewUrl::External(url))
        .title("Claiming…")
        .inner_size(620.0, 800.0)
        .initialization_script(AUTO_CLAIM_SCRIPT)
        .build()
        .map_err(|e| e.to_string())?;

    tokio::time::sleep(Duration::from_secs(8)).await;

    let final_url = window
        .url()
        .map(|u| u.as_str().to_string())
        .unwrap_or_default();

    if !final_url.contains("purchase") {
        let _ = window.close();
        Ok(ClaimResult {
            offer_id,
            status: "claimed".to_string(),
            message: "Order completed.".to_string(),
        })
    } else {
        // Leave the window open so the user can finish manually.
        Ok(ClaimResult {
            offer_id,
            status: "manual".to_string(),
            message: "Finish the claim in the opened window (captcha / confirmation).".to_string(),
        })
    }
}

/// Claim every supplied offer sequentially, returning a result per offer.
#[tauri::command]
pub async fn claim_all_games(
    app: AppHandle,
    offers: Vec<(String, String)>,
) -> Result<Vec<ClaimResult>, String> {
    let mut results = Vec::new();
    for (namespace, offer_id) in offers {
        match claim_game(app.clone(), namespace, offer_id.clone()).await {
            Ok(r) => results.push(r),
            Err(e) => results.push(ClaimResult {
                offer_id,
                status: "failed".to_string(),
                message: e,
            }),
        }
        tokio::time::sleep(Duration::from_secs(2)).await;
    }
    Ok(results)
}
