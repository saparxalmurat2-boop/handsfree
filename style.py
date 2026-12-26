"""How the videos look. Change a value here and every lesson changes.

Sizes are in pixels of the 1080x1920 video.
"""

# ---- Picture ---------------------------------------------------------------
WIDTH = 1080
HEIGHT = 1920
FPS = 30  # pictures in one second

# ---- Time, in seconds ------------------------------------------------------
SHORTEST = 12
LONGEST = 20
INTRO = 1.2              # only the question and the code
GUESS = 3                # the answer is hidden for this long
LAST_LOOK = 1.2          # extra time at the end
LETTERS_PER_SECOND = 15  # how fast people read a caption

# ---- Safe zone -------------------------------------------------------------
# Text never goes into these margins. YouTube puts the like, comment and share
# buttons on the right, and the title and channel name at the bottom.
SAFE_TOP = 288
SAFE_RIGHT = 192
SAFE_BOTTOM = 672
SAFE_LEFT = 48

# ---- Colours ---------------------------------------------------------------
BACKGROUND = "#0F172A"
TEXT = "#F8FAFC"
RUNNING_LINE = "#FFD43B"
BOX = "#3776AB"

PANEL = "#1E293B"     # behind the code
OUTPUT = "#0A101E"    # behind the output
BORDER = "#334155"    # thin line around the output
QUIET = "#94A3B8"     # index numbers and small labels
LEFT_OUT = "#FB7185"  # marks what the code does not take

# Colours of the code. The running line is yellow, so it needs darker ones.
CODE = {
    "text": "#F8FAFC",
    "keyword": "#F0ABFC",
    "function": "#7DD3FC",
    "number": "#FDBA74",
    "string": "#86EFAC",
    "comment": "#94A3B8",
}
CODE_ON_RUNNING_LINE = {
    "text": "#0F172A",
    "keyword": "#86198F",
    "function": "#1E40AF",
    "number": "#9A3412",
    "string": "#14532D",
    "comment": "#475569",
}

# Py, the snake. Green, so it never looks like the blue and yellow Python logo.
PY_BODY = "#34D399"
PY_STRIPE = "#0E9F6E"
PY_BELLY = "#A7F3D0"
PY_CHEEK = "#FDA4AF"
PY_TONGUE = "#FB7185"
PY_EYE = "#F8FAFC"
PY_PUPIL = "#0F172A"

# ---- Fonts -----------------------------------------------------------------
# The files are in the fonts folder, so nobody has to install them.
FONT_QUESTION = "Inter-Bold.otf"
FONT_CAPTION = "Inter-SemiBold.otf"
FONT_CODE = "JetBrainsMono-Medium.ttf"
FONT_VALUE = "JetBrainsMono-Bold.ttf"

# Biggest text sizes. Long text shrinks by itself until it fits.
QUESTION_SIZE = 94
CODE_SIZE = 50
VALUE_SIZE = 56      # numbers inside the boxes
LONG_VALUE = 36      # a box gets wider, if it can, before its text gets smaller than this
INDEX_SIZE = 38      # numbers under the boxes
TAG_SIZE = 34        # the name of the loop variable
KEY_SIZE = 44        # keys of a dictionary
OLD_SIZE = 40        # a value that was replaced
CAPTION_SIZE = 54
OUTPUT_SIZE = 62
LABEL_SIZE = 34      # "nums" and "Natija"
SMALLEST_SIZE = 24   # text that needs to be smaller than this is too long

# ---- Boxes and spaces ------------------------------------------------------
QUESTION_WIDTH = 596   # Py needs the space to the right of the question
QUESTION_HEIGHT = 226  # from the top of the question to the code
LINE_HEIGHT = 76       # one line of code
CORNER = 28            # how round the big boxes are
PADDING = 24           # above and below the code
INSET = 30             # left and right of the text inside a big box
TAIL = 54              # space for Py's tail at the end of the code lines
GAP = 32               # between the code and the picture
CAPTION_HEIGHT = 124   # between the picture and the output

LIST_BOX = 156         # usual width of a list box; long lists get thinner boxes
LIST_BOX_HEIGHT = 132
LIST_GAP = 14
LIST_CORNER = 22
TAKEN_UP = 14          # how far a taken box moves up
TAKEN_EDGE = 6         # its yellow edge
FADE = 0.6             # how dark the boxes get that are not taken

VARIABLE_BOX = 240     # usual width of the box of a variable
VARIABLE_GAP = 90      # between a list and the variables

CARD = 330             # usual width of a card of a dictionary: a key with its value
CARD_GAP = 24
KEY_HEIGHT = 64        # upper part of the card, with the key

OUTPUT_HEIGHT = 124    # for one line of output
OUTPUT_LINE = 66       # for each line more

SMALLEST_ZOOM = 0.7    # long lessons shrink, but not more than this

# ---- Voice -----------------------------------------------------------------
VOICE_LEVEL = -15.5  # how loud the voice is, in decibels: -18 is quieter, -13 is louder

# ---- Words on the screen ---------------------------------------------------
OUTPUT_LABEL = "Natija"
