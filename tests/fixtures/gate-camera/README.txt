Gate camera fixtures (docs/GATE-CAMERA.md). SYNTHETIC values only: no real plate, person, camera or site. Shapes follow
PUBLIC vendor documentation only (no vendor code, firmware, SDK or captured traffic):
- axis-lpv-http-post.json: key set of the "HTTP POST" sample, Push events, AXIS License Plate Verifier API,
  https://developer.axis.com/vapix/applications/license-plate-verifier-api/ (read 2026-12-06). Values replaced;
  "datetime" left empty (its digit run trips the repo personal-data scanner; the adapter reads capture_timestamp).
- hikvision-isapi-aid.xml: XML_EventNotificationAlert with the AID / PlateInfo block, Hikvision open platform page
  https://open.hikvision.com/hardware/XMLs/XML_EventNotificationAlert.html (read 2026-12-06). Required elements whose
  enumeration values could not be read on the page (AID/illegalTrafficEvent, PlateInfo/plateType) are left out rather
  than invented; the adapter does not read them. The separate Hikvision "ANPR" event block is NOT public: not supported.
- lensiq-generic.json: LENSIQ's own normalised format (for edge boxes, the LAN receiver and the mock camera).
- Dahua: no public payload documentation found; no fixture, the adapter refuses (vendor_undocumented).
