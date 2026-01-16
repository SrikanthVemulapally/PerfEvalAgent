# Azure OpenAI Setup Guide

This guide explains how to configure Azure OpenAI for the LLM Release Summary feature.

## Prerequisites

- An active Azure subscription
- Access to Azure OpenAI Service (requires approval)

## Steps to Configure Azure OpenAI

### 1. Create Azure OpenAI Resource

1. Go to the [Azure Portal](https://portal.azure.com)
2. Click **Create a resource**
3. Search for **Azure OpenAI**
4. Click **Create**
5. Fill in the required information:
   - **Subscription**: Select your subscription
   - **Resource group**: Create new or select existing
   - **Region**: Choose a supported region (e.g., East US, West Europe)
   - **Name**: Enter a unique name for your resource
   - **Pricing tier**: Select appropriate tier
6. Click **Review + create**, then **Create**

### 2. Deploy a Model

1. Navigate to your Azure OpenAI resource in the Azure Portal
2. Click on **Model deployments** in the left menu
3. Click **Create new deployment**
4. Configure the deployment:
   - **Model**: Select **gpt-4** or **gpt-4-turbo** (recommended)
   - **Deployment name**: Choose a name (e.g., `gpt-4-deployment`)
   - **Model version**: Select the latest version
5. Click **Create**

### 3. Get Your Credentials

1. In your Azure OpenAI resource, go to **Keys and Endpoint**
2. Copy the following values:
   - **KEY 1** or **KEY 2** (either works)
   - **Endpoint** (e.g., `https://your-resource-name.openai.azure.com`)
3. Note your **Deployment name** from step 2

### 4. Configure Environment Variables

Create or update your `.env` file in the project root:

```bash
AZURE_OPENAI_API_KEY=your_key_from_step_3
AZURE_OPENAI_ENDPOINT=https://your-resource-name.openai.azure.com
AZURE_OPENAI_DEPLOYMENT_NAME=your_deployment_name_from_step_2
PORT=3001
```

**Example:**
```bash
AZURE_OPENAI_API_KEY=abc123def456ghi789jkl012mno345pqr678stu901vwx234yz
AZURE_OPENAI_ENDPOINT=https://my-openai-resource.openai.azure.com
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4-deployment
PORT=3001
```

### 5. Verify Configuration

1. Start the application:
   ```bash
   npm run dev
   ```

2. Upload your data files (Stories and Defects)

3. Navigate to the **AI-Powered Release Summary** section

4. Select a target version and click **Generate Summary**

5. If configured correctly, you should see the AI-generated release notes

## Troubleshooting

### Error: "Azure OpenAI not configured"
- Verify all three environment variables are set in your `.env` file
- Ensure there are no extra spaces or quotes around the values
- Restart the development server after changing `.env`

### Error: "No response from Azure OpenAI"
- Check that your deployment is active in the Azure Portal
- Verify the deployment name matches exactly (case-sensitive)
- Ensure your Azure OpenAI resource has sufficient quota

### Error: "401 Unauthorized"
- Verify your API key is correct
- Check that the key hasn't expired or been regenerated
- Ensure you copied the full key without truncation

### Error: "404 Not Found"
- Verify the endpoint URL is correct
- Ensure the endpoint includes `https://` and `.openai.azure.com`
- Check that the deployment name exists in your resource

### Error: "429 Too Many Requests"
- Your deployment has hit rate limits
- Wait a few moments and try again
- Consider upgrading your pricing tier for higher limits

## Supported Models

The application works with the following Azure OpenAI models:
- **GPT-4 Turbo** (recommended) - Best quality, supports JSON mode
- **GPT-4** - High quality, supports JSON mode
- **GPT-3.5 Turbo** - Faster, lower cost (may have reduced quality)

## API Version

The application uses API version `2024-02-15-preview`, which supports:
- JSON response format
- Chat completions
- System and user messages

## Cost Considerations

- Azure OpenAI charges per token (input + output)
- Release summary generation typically uses 500-2000 tokens per request
- Monitor usage in the Azure Portal under **Metrics**
- Set up budget alerts to avoid unexpected costs

## Security Best Practices

1. **Never commit `.env` file** - It's already in `.gitignore`
2. **Rotate keys regularly** - Generate new keys periodically
3. **Use managed identities** - For production deployments
4. **Restrict network access** - Configure firewall rules in Azure
5. **Monitor usage** - Set up alerts for unusual activity

## Additional Resources

- [Azure OpenAI Documentation](https://learn.microsoft.com/en-us/azure/ai-services/openai/)
- [Azure OpenAI Pricing](https://azure.microsoft.com/en-us/pricing/details/cognitive-services/openai-service/)
- [Model Availability](https://learn.microsoft.com/en-us/azure/ai-services/openai/concepts/models)
- [Quota Management](https://learn.microsoft.com/en-us/azure/ai-services/openai/quotas-limits)
