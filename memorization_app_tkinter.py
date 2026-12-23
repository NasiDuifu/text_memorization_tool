"""
The GUI for the text memorization tool.

The app has two screens that share one window:
    - HomeScreen: where the user enters the text, number of rounds, and seed.
    - MemorizationScreen: where the user steps through the rounds.
"""

import math
import tkinter as tk
from tkinter import font as tkfont
from tkinter import messagebox, ttk

from memorization_sets import DEFAULT_SEED, build_memorization_set

# Font used across the app, and its sizes at 100% zoom
FONT_FAMILY = "Segoe UI"
TEXT_FONT_SIZE = 14
LABEL_FONT_SIZE = 11

# Space (in pixels at 100% zoom) between the edge of the window and its contents
WINDOW_PADDING = 20

# Look of the rounded textboxes (radius and padding are in pixels at 100% zoom)
CORNER_RADIUS = 15
TEXT_PADDING = 8
BOX_COLOR = "#ffffff"
BOX_BORDER_COLOR = "#a0a0a0"

# Zoom levels, in percent
DEFAULT_ZOOM = 100
MIN_ZOOM = 50
MAX_ZOOM = 200
ZOOM_STEP = 10

# How far the mouse wheel reports moving for one notch
WHEEL_NOTCH = 120


# Converts text entered by the user into a whole number.
# Input:  value (str) - the text to convert.
# Output: int or None - the number, or None if the text isn't a whole number.
def parse_whole_number(value):
    try:
        return int(value)
    except ValueError:
        return None


# Scales a size to match a zoom level.
# Inputs: size (int) - the size at 100% zoom.
#         zoom (int) - the zoom level, in percent.
# Output: int - the scaled size (at least 1).
def scale_size(size, zoom):
    return max(1, round(size * zoom / 100))


# The main window. Holds both screens, switches between them, and controls the
# zoom level.
class MemorizationApp(tk.Tk):

    # Creates the window and both screens, then shows the home screen.
    # Inputs: none.
    # Outputs: none.
    def __init__(self):
        super().__init__()
        self.title("Text Memorization Tool")
        self.geometry("800x600")
        self.minsize(560, 400)

        # Create the shared fonts. Resizing these resizes everything using them.
        self.text_font = tkfont.Font(self, family=FONT_FAMILY, size=TEXT_FONT_SIZE)
        self.label_font = tkfont.Font(self, family=FONT_FAMILY, size=LABEL_FONT_SIZE)

        # Create both screens. Only one is displayed at a time.
        self.home_screen = HomeScreen(
            self, self.text_font, self.label_font, on_send=self.start_memorizing
        )
        self.memorization_screen = MemorizationScreen(
            self, self.text_font, on_exit=self.show_home
        )

        # Set up zooming, then show the home screen at the default zoom
        self.create_zoom_control()
        self.bind_zoom_shortcuts()
        self.set_zoom(DEFAULT_ZOOM)
        self.show_home()

    # Creates the [-] 100% [+] zoom control in the bottom left of the window.
    # It sits on top of both screens, and always stays the same size so its
    # buttons don't move away from the mouse while zooming.
    # Inputs: none.
    # Outputs: none.
    def create_zoom_control(self):
        style = ttk.Style(self)
        style.configure("Zoom.TLabel", font=(FONT_FAMILY, LABEL_FONT_SIZE))
        style.configure("Zoom.TButton", font=(FONT_FAMILY, LABEL_FONT_SIZE))

        self.zoom_control = ttk.Frame(self)
        self.zoom_out_button = ttk.Button(
            self.zoom_control,
            text="−",
            width=3,
            style="Zoom.TButton",
            command=lambda: self.set_zoom(self.zoom - ZOOM_STEP),
        )
        self.zoom_out_button.pack(side="left")
        self.zoom_label = ttk.Label(
            self.zoom_control, width=5, anchor="center", style="Zoom.TLabel"
        )
        self.zoom_label.pack(side="left", padx=5)
        self.zoom_in_button = ttk.Button(
            self.zoom_control,
            text="+",
            width=3,
            style="Zoom.TButton",
            command=lambda: self.set_zoom(self.zoom + ZOOM_STEP),
        )
        self.zoom_in_button.pack(side="left")

    # Sets up the zoom shortcuts: Ctrl and +, Ctrl and -, Ctrl+0 to reset, and
    # Ctrl + mouse wheel.
    # Inputs: none.
    # Outputs: none.
    def bind_zoom_shortcuts(self):
        # Keyboard shortcuts. "equal" is the + key without Shift, and the "KP"
        # keys are on the number pad.
        for key in ("plus", "equal", "KP_Add"):
            self.bind(
                f"<Control-{key}>", lambda event: self.set_zoom(self.zoom + ZOOM_STEP)
            )
        for key in ("minus", "KP_Subtract"):
            self.bind(
                f"<Control-{key}>", lambda event: self.set_zoom(self.zoom - ZOOM_STEP)
            )
        for key in ("Key-0", "KP_0"):
            self.bind(f"<Control-{key}>", lambda event: self.set_zoom(DEFAULT_ZOOM))

        # Mouse wheel shortcut. Textboxes and scrollbars normally scroll with
        # the wheel, so that is turned off while Ctrl is held.
        self.wheel_movement = 0
        self.bind("<Control-MouseWheel>", self.zoom_with_wheel)
        for widget_class in ("Text", "TScrollbar"):
            self.bind_class(widget_class, "<Control-MouseWheel>", lambda event: None)

    # Zooms by one step for each notch the mouse wheel moves. Touchpads report
    # many small movements, so these are added up until they make a full notch.
    # Input:  event (tk event) - the mouse wheel event.
    # Outputs: none.
    def zoom_with_wheel(self, event):
        self.wheel_movement += event.delta
        notches = int(self.wheel_movement / WHEEL_NOTCH)
        if notches:
            self.wheel_movement -= notches * WHEEL_NOTCH
            self.set_zoom(self.zoom + notches * ZOOM_STEP)

    # Changes the zoom level and resizes both screens to match it. The size of
    # the window itself doesn't change.
    # Input:  zoom (int) - the new zoom level, in percent. Levels outside of
    #             the allowed range are moved to the nearest allowed level.
    # Outputs: none.
    def set_zoom(self, zoom):
        self.zoom = max(MIN_ZOOM, min(MAX_ZOOM, zoom))

        # Resize the text, labels, and buttons
        self.text_font.configure(size=scale_size(TEXT_FONT_SIZE, self.zoom))
        self.label_font.configure(size=scale_size(LABEL_FONT_SIZE, self.zoom))
        style = ttk.Style(self)
        style.configure("TLabel", font=self.label_font)
        style.configure("TButton", font=self.label_font)

        # Resize the spacing and textboxes. The bottom row of each screen is
        # kept tall enough for the zoom control to fit in it.
        control_height = self.zoom_control.winfo_reqheight()
        self.home_screen.apply_zoom(self.zoom, control_height)
        self.memorization_screen.apply_zoom(self.zoom, control_height)

        # Update the zoom control, disabling a button at the end of the range
        padding = scale_size(WINDOW_PADDING, self.zoom)
        self.zoom_control.place(relx=0, rely=1, x=padding, y=-padding, anchor="sw")
        self.zoom_label.configure(text=f"{self.zoom}%")
        self.zoom_out_button.configure(
            state="normal" if self.zoom > MIN_ZOOM else "disabled"
        )
        self.zoom_in_button.configure(
            state="normal" if self.zoom < MAX_ZOOM else "disabled"
        )

    # Switches to the home screen. The user's previous inputs are kept.
    # Inputs: none.
    # Outputs: none.
    def show_home(self):
        self.memorization_screen.pack_forget()
        self.home_screen.pack(fill="both", expand=True)

    # Builds the rounds from the user's inputs, then switches to the
    # memorization screen.
    # Inputs: text (str) - the text to memorize.
    #         num_rounds (int) - the number of rounds that remove words.
    #         seed (int) - the seed used to randomize which words are removed.
    # Outputs: none.
    def start_memorizing(self, text, num_rounds, seed):
        rounds = build_memorization_set(text, num_rounds, seed)
        self.home_screen.pack_forget()
        self.memorization_screen.pack(fill="both", expand=True)
        self.memorization_screen.load_rounds(rounds)


# A large textbox with rounded corners and a scrollbar. tkinter's textboxes are
# always square, so this draws a rounded box and puts a borderless textbox
# inside of it. The textbox itself is available as "text".
class RoundedTextBox(tk.Canvas):

    # Creates the textbox and scrollbar. The box is drawn once it has a size.
    # Inputs: parent (tk widget) - the widget this box belongs to.
    #         font (tk font) - the font of the text.
    #         text_options - any other options to give to the textbox.
    # Outputs: none.
    def __init__(self, parent, font, **text_options):
        # Match the background to the window so only the rounded box is visible
        self.window_color = ttk.Style(parent).lookup("TFrame", "background")
        super().__init__(
            parent, width=1, height=1, highlightthickness=0, bg=self.window_color
        )
        self.radius = CORNER_RADIUS
        self.corner_images = []

        # Put the scrollbar and textbox inside, without changing the box's size.
        # wrap="word" only starts a new line at a space, so a single blank is
        # never split across two lines.
        self.pack_propagate(False)
        self.scrollbar = ttk.Scrollbar(self)
        self.scrollbar.pack(side="right", fill="y")
        self.text = tk.Text(
            self,
            wrap="word",
            font=font,
            width=1,
            height=1,
            borderwidth=0,
            highlightthickness=0,
            bg=BOX_COLOR,
            yscrollcommand=self.scrollbar.set,
            **text_options,
        )
        self.text.pack(side="left", fill="both", expand=True)
        self.scrollbar.configure(command=self.text.yview)

        # Redraw the box whenever its size changes
        self.bind("<Configure>", lambda event: self.draw_box())

    # Resizes the rounded corners and the space around the text.
    # Input:  zoom (int) - the zoom level, in percent.
    # Outputs: none.
    def apply_zoom(self, zoom):
        self.radius = scale_size(CORNER_RADIUS, zoom)
        self.corner_images = self.create_corner_images()

        # Keep the square textbox and scrollbar clear of the rounded corners
        inset = math.ceil(self.radius * 0.3) + 2
        self.scrollbar.pack_configure(padx=(0, inset), pady=inset)
        self.text.pack_configure(padx=(inset, 0), pady=inset)
        text_padding = scale_size(TEXT_PADDING, zoom)
        self.text.configure(padx=text_padding, pady=text_padding)
        self.draw_box()

    # Creates an image of each rounded corner. The colors are blended along the
    # curve, because shapes drawn directly by tkinter have jagged edges.
    # Inputs: none.
    # Output: list[tk.PhotoImage] - the top left, top right, bottom left, and
    #         bottom right corners.
    def create_corner_images(self):
        # Get the red, green, and blue values (0 to 255) of each color
        outside, border, inside = (
            [value // 256 for value in self.winfo_rgb(color)]
            for color in (self.window_color, BOX_BORDER_COLOR, BOX_COLOR)
        )

        # Work out the color of every pixel in the top left corner, based on
        # how far it is from the center of the curve
        rows = []
        for y in range(self.radius):
            row = []
            for x in range(self.radius):
                distance = math.hypot(self.radius - x - 0.5, self.radius - y - 0.5)
                # How much of the pixel is within the outer and inner edges of
                # the 1 pixel wide border (0 = none of it, 1 = all of it)
                in_outer = max(0, min(1, self.radius - distance + 0.5))
                in_inner = max(0, min(1, self.radius - 1 - distance + 0.5))
                blended = [
                    round(o * (1 - in_outer) + b * (in_outer - in_inner) + i * in_inner)
                    for o, b, i in zip(outside, border, inside)
                ]
                row.append("#%02x%02x%02x" % tuple(blended))
            rows.append(row)

        # Flip the top left corner to make the other three
        flipped_rows = [row[::-1] for row in rows]
        images = []
        for corner in (rows, flipped_rows, rows[::-1], flipped_rows[::-1]):
            image = tk.PhotoImage(master=self, width=self.radius, height=self.radius)
            image.put(" ".join("{" + " ".join(row) + "}" for row in corner))
            images.append(image)
        return images

    # Draws the box at its current size, with a rounded image on each corner.
    # Inputs: none.
    # Outputs: none.
    def draw_box(self):
        width, height = self.winfo_width(), self.winfo_height()
        self.delete("all")
        self.create_rectangle(
            0, 0, width - 1, height - 1, fill=BOX_COLOR, outline=BOX_BORDER_COLOR
        )
        corners = (
            (0, 0, "nw"),
            (width, 0, "ne"),
            (0, height, "sw"),
            (width, height, "se"),
        )
        for image, (x, y, anchor) in zip(self.corner_images, corners):
            self.create_image(x, y, image=image, anchor=anchor)


# The screen where the user enters the text, number of rounds, and seed.
class HomeScreen(ttk.Frame):

    # Creates the textboxes, their labels, and the Send button.
    # Inputs: parent (tk widget) - the window this screen belongs to.
    #         text_font (tk font) - the font of the main textbox.
    #         label_font (tk font) - the font of the smaller textboxes.
    #         on_send (function) - called with (text, num_rounds, seed) when
    #             the user presses Send and all of the inputs are valid.
    # Outputs: none.
    def __init__(self, parent, text_font, label_font, on_send):
        super().__init__(parent)
        self.label_font = label_font
        self.on_send = on_send

        # Let the main textbox take up any extra space in the window
        self.columnconfigure(0, weight=1)
        self.rowconfigure(2, weight=1)

        # Seed label and textbox (top right corner)
        seed_frame = ttk.Frame(self)
        seed_frame.grid(row=0, column=0, sticky="e")
        self.seed_label = ttk.Label(seed_frame, text="Seed:")
        self.seed_label.pack(side="left")
        self.seed_entry = ttk.Entry(seed_frame, width=10, font=label_font)
        self.seed_entry.insert(0, str(DEFAULT_SEED))
        self.seed_entry.pack(side="left")

        # Main text label and textbox, with a scrollbar (center)
        ttk.Label(self, text="Input Text:").grid(row=1, column=0, sticky="w")
        self.text_container = RoundedTextBox(self, text_font, undo=True)
        self.text_container.grid(row=2, column=0, sticky="nsew")
        self.text_box = self.text_container.text

        # Number of rounds label and textbox (below the main textbox)
        rounds_frame = ttk.Frame(self)
        rounds_frame.grid(row=3, column=0)
        self.rounds_label = ttk.Label(rounds_frame, text="Number of Rounds:")
        self.rounds_label.pack(side="left")
        self.rounds_entry = ttk.Entry(rounds_frame, width=10, font=label_font)
        self.rounds_entry.pack(side="left")

        # Send button (below the rounds textbox)
        self.send_button = ttk.Button(self, text="Send", command=self.send)
        self.send_button.grid(row=4, column=0)

    # Resizes the main textbox and the spacing between everything.
    # Inputs: zoom (int) - the zoom level, in percent.
    #         bottom_height (int) - the smallest height, in pixels, that the
    #             bottom row can be.
    # Outputs: none.
    def apply_zoom(self, zoom, bottom_height):
        small_gap, large_gap = scale_size(5, zoom), scale_size(15, zoom)
        self.configure(padding=scale_size(WINDOW_PADDING, zoom))
        self.seed_label.pack_configure(padx=(0, small_gap))
        self.rounds_label.pack_configure(padx=(0, small_gap))
        self.text_container.grid_configure(pady=(small_gap, large_gap))
        self.send_button.grid_configure(pady=(large_gap, 0))
        self.rowconfigure(4, minsize=bottom_height)
        self.text_container.apply_zoom(zoom)

        # Set the font of the smaller textboxes again, because they don't
        # re-center their text when the font is resized
        for entry in (self.seed_entry, self.rounds_entry):
            entry.configure(font=self.label_font)

    # Checks the user's inputs. If they are all valid, passes them on to start
    # memorizing. Otherwise, shows a message saying what needs to be fixed.
    # Inputs: none (reads from the textboxes).
    # Outputs: none.
    def send(self):
        text = self.text_box.get("1.0", "end").strip()
        num_rounds = parse_whole_number(self.rounds_entry.get())
        seed = parse_whole_number(self.seed_entry.get())

        # Collect a message for every input that isn't valid
        problems = []
        if not text:
            problems.append("Please enter some text to memorize.")
        if num_rounds is None or num_rounds < 1:
            problems.append("Number of rounds must be a whole number of 1 or more.")
        if seed is None:
            problems.append("Seed must be a whole number.")

        # Stay on this screen if anything needs to be fixed
        if problems:
            messagebox.showerror("Check your inputs", "\n".join(problems), parent=self)
            return

        self.on_send(text, num_rounds, seed)


# The screen that shows the text for one round at a time.
class MemorizationScreen(ttk.Frame):

    # Creates the arrow buttons, round label, round text, and Exit button.
    # Inputs: parent (tk widget) - the window this screen belongs to.
    #         text_font (tk font) - the font of the round text.
    #         on_exit (function) - called with no inputs when the user presses
    #             Exit.
    # Outputs: none.
    def __init__(self, parent, text_font, on_exit):
        super().__init__(parent)

        # The text for every round, and the number of the round being shown
        self.rounds = []
        self.current_round = 0

        # Let the round text take up any extra space in the window
        self.columnconfigure(0, weight=1)
        self.rowconfigure(1, weight=1)

        # Arrow buttons on either side of the round label (top left)
        navigation_frame = ttk.Frame(self)
        navigation_frame.grid(row=0, column=0, sticky="w")
        self.left_button = ttk.Button(
            navigation_frame, text="◀", width=3, command=lambda: self.change_round(-1)
        )
        self.left_button.pack(side="left")
        self.round_label = ttk.Label(navigation_frame)
        self.round_label.pack(side="left")
        self.right_button = ttk.Button(
            navigation_frame, text="▶", width=3, command=lambda: self.change_round(1)
        )
        self.right_button.pack(side="left")

        # Round text, with a scrollbar (middle)
        self.text_container = RoundedTextBox(self, text_font, state="disabled")
        self.text_container.grid(row=1, column=0, sticky="nsew")
        self.round_text = self.text_container.text

        # Keep the round text centered when the window is resized
        self.round_text.tag_configure("round", justify="center")
        self.round_text.bind("<Configure>", lambda event: self.center_text())

        # Exit button (bottom right)
        self.exit_button = ttk.Button(self, text="Exit", command=on_exit)
        self.exit_button.grid(row=2, column=0, sticky="e")

    # Resizes the round text and the spacing between everything.
    # Inputs: zoom (int) - the zoom level, in percent.
    #         bottom_height (int) - the smallest height, in pixels, that the
    #             bottom row can be.
    # Outputs: none.
    def apply_zoom(self, zoom, bottom_height):
        self.configure(padding=scale_size(WINDOW_PADDING, zoom))
        self.round_label.pack_configure(padx=scale_size(10, zoom))
        self.text_container.grid_configure(pady=scale_size(15, zoom))
        self.rowconfigure(2, minsize=bottom_height)
        self.text_container.apply_zoom(zoom)
        self.center_text()

    # Loads a new memorization set and shows its first round (Round 0).
    # Input:  rounds (list[str]) - the text for each round, in order.
    # Outputs: none.
    def load_rounds(self, rounds):
        self.rounds = rounds
        self.current_round = 0
        self.show_current_round()

    # Moves forward or backward through the rounds.
    # Input:  step (int) - how many rounds to move by (1 for the next round,
    #             -1 for the previous round).
    # Outputs: none.
    def change_round(self, step):
        new_round = self.current_round + step
        if 0 <= new_round < len(self.rounds):
            self.current_round = new_round
            self.show_current_round()

    # Updates the label, arrow buttons, and text to match the current round.
    # Inputs: none.
    # Outputs: none.
    def show_current_round(self):
        last_round = len(self.rounds) - 1
        self.round_label.configure(text=f"Round {self.current_round}/{last_round}")

        # Disable an arrow when there are no more rounds in its direction
        self.left_button.configure(
            state="normal" if self.current_round > 0 else "disabled"
        )
        self.right_button.configure(
            state="normal" if self.current_round < last_round else "disabled"
        )

        # Replace the text. The textbox has to be enabled while it's changed,
        # and is otherwise disabled so the user can't type in it.
        self.round_text.configure(state="normal")
        self.round_text.delete("1.0", "end")
        self.round_text.insert("1.0", self.rounds[self.current_round], "round")
        self.round_text.configure(state="disabled")
        self.center_text()

    # Centers the round text vertically by adding space above it. Text that is
    # too tall to fit starts at the top and can be scrolled instead.
    # Inputs: none.
    # Outputs: none.
    def center_text(self):
        # Measure the height of the text without any added space
        self.round_text.tag_configure("round", spacing1=0)
        self.update_idletasks()
        text_height = self.round_text.tk.call(
            self.round_text, "count", "-update", "-ypixels", "1.0", "end"
        )

        # Split the leftover space evenly above and below the text
        padding = 2 * int(str(self.round_text.cget("pady")))
        free_space = self.round_text.winfo_height() - padding - int(text_height)
        self.round_text.tag_configure("round", spacing1=max(0, free_space // 2))


# Opens the app.
# Inputs: none.
# Outputs: none.
def main():
    MemorizationApp().mainloop()


if __name__ == "__main__":
    main()
