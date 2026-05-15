import google.generativeai as genai
import os

print('got key', bool(os.getenv('GEMINI_API_KEY')))
if os.getenv('GEMINI_API_KEY'):
    genai.configure(api_key=os.getenv('GEMINI_API_KEY'))
    try:
        models = genai.list_models()
        print('models:', models)
    except Exception as e:
        print('error listing models', e)
else:
    print('no key')
