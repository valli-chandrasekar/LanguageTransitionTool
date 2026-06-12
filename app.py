from flask import Flask, render_template, request, send_file
from deep_translator import GoogleTranslator
from gtts import gTTS
import io

app = Flask(__name__)

@app.route("/", methods=["GET", "POST"])
def home():
    translated_text = ""
    input_text = ""
    error = None

    if request.method == "POST":
        # Retrieve form data with safety defaults
        input_text = request.form.get("text", "")
        source = request.form.get("source", "en")
        target = request.form.get("target", "ta")

        # Process translation only if input text is provided
        if input_text.strip():
            try:
                translated_text = GoogleTranslator(
                    source=source,
                    target=target
                ).translate(input_text)
            except Exception as e:
                # Capture translation or network error to display in frontend
                error = f"Translation failed: {str(e)}"

    return render_template(
        "index.html",
        translated_text=translated_text,
        input_text=input_text,
        error=error
    )

@app.route("/tts")
def tts():
    """
    Generate Text-to-Speech (TTS) audio using gTTS.
    Returns an MP3 audio stream generated in-memory.
    """
    text = request.args.get("text", "")
    lang = request.args.get("lang", "en")

    if not text.strip():
        return "Text parameter is required", 400

    try:
        # Generate TTS audio object
        tts_obj = gTTS(text=text, lang=lang)
        
        # Write to in-memory bytes stream to avoid temp files on disk
        fp = io.BytesIO()
        tts_obj.write_to_fp(fp)
        fp.seek(0)
        
        return send_file(
            fp,
            mimetype="audio/mp3",
            as_attachment=False,
            download_name="tts.mp3"
        )
    except Exception as e:
        return f"TTS generation failed: {str(e)}", 500

if __name__ == "__main__":
    app.run(debug=True)