from supabase import create_client, Client

# Replace these with your actual project URL and anon key
SUPABASE_URL = "https://<supabase-red>.supabase.co/"
SUPABASE_ANON_KEY = "your-anon-key-here"

supabase: Client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)

response = supabase.functions.invoke(
    "create-user",
    invoke_options={
        "body": {
            "email": "test@gmail.com",
            "password": "password123",
            "username": "nico2",
            "role": "admin"
        }
    }
)

# Print the raw response
print("Raw response:", response)
