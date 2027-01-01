-- The first lock, before the rights filter: that one also matches an empty key as long as the new
-- kind of keys is not set.

-- Open without a key. Every other way needs one, also a way that nobody wrote down here.
local OPEN = { ["sign-in-keys"] = true, ["files"] = true, ["shut"] = true }
local LIVE = "live"

local function value(name)
  return os.getenv(name) or ""
end

-- What a caller shows -> the token that the parts inside understand.
local function known_keys()
  local public, service = value("ANON_KEY"), value("SERVICE_ROLE_KEY")
  local keys = { [public] = public, [service] = service }
  local new_public, new_service = value("SUPABASE_PUBLISHABLE_KEY"), value("SUPABASE_SECRET_KEY")
  local public_token = value("ANON_KEY_ASYMMETRIC")
  local service_token = value("SERVICE_ROLE_KEY_ASYMMETRIC")
  if new_public ~= "" and new_service ~= "" and public_token ~= "" and service_token ~= "" then
    keys[new_public] = public_token
    keys[new_service] = service_token
  end
  keys[""] = nil
  return keys
end

local KEYS = known_keys()

-- A websocket of a browser cannot send a header: its key stands in the address.
local function key_of(headers)
  local shown = headers:get("apikey")
  if shown ~= nil then
    return shown
  end
  local query = string.match(headers:get(":path") or "", "%?(.*)$") or ""
  return string.match("&" .. query, "&apikey=([^&]*)") or ""
end

local function has_own_token(authorization)
  local token = string.match(authorization or "", "^[Bb][Ee][Aa][Rr][Ee][Rr] (.+)$")
  return token ~= nil and string.sub(token, 1, 3) ~= "sb_"
end

local function show_inside(headers, token)
  headers:replace("apikey", token)
  local path = string.gsub(headers:get(":path"), "([?&]apikey=)[^&]*", function(name)
    return name .. token
  end)
  headers:replace(":path", path)
end

function envoy_on_request(handle)
  local headers = handle:headers()
  local route = handle:streamInfo():routeName()
  local token = KEYS[key_of(headers)]
  if token == nil then
    if not OPEN[route] then
      handle:respond({ [":status"] = "401", ["content-type"] = "text/plain" }, "Unauthorized")
    end
    return
  end
  show_inside(headers, token)
  if route == LIVE then
    headers:replace("x-api-key", token)
  elseif not has_own_token(headers:get("authorization")) then
    headers:replace("authorization", "Bearer " .. token)
  end
end
