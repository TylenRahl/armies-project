# The picture scripts

Every unit picture in `public/images/` is drawn by code here: Python writes SVG figures, one headless Chromium
screenshot turns a sheet of them into pixels, and the result is cut into one token per model (facing up, on its base).

    python3 tools/art/tow_redraw_<prefix>.py svg            # write the army's drawing sheet (all.html)
    tools/art/token-svg/shot.sh <sheet folder> <height>     # one screenshot of the sheet
    python3 tools/art/tow_redraw.py write <prefix>           # cut the tokens into public/images and the manifest

Shared pieces: `tow_token_svg.py` (shapes, palette), `tow_token_lib.py` (the sheet and token pipeline),
`tow_humans.py` (the human figure), `tow_machines.py` (war machines), `tow_woc_big.py` (big models and horses).
`superseded-pictures/` keeps older art; `old-data-builders/` the scripts that built the known world data.
