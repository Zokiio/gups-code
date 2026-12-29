use gups_sdk::{Client, Options};
use std::time::Duration;

#[tokio::main(flavor = "current_thread")]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let home = std::env::var("GUPS_HOME")?;
    tokio::time::timeout(Duration::from_secs(15), async {
        let mut client = Client::local(
            home,
            Options {
                required: vec!["catalog.pages".into()],
                ..Options::default()
            },
        )
        .await?;
        let mut before = None;
        loop {
            let page = client.projects(before.as_ref(), 50).await?;
            for project in page.items {
                println!("{} {}", project.id, project.name);
            }
            before = page.next_before;
            if before.is_none() {
                break;
            }
        }
        Ok::<_, gups_sdk::Error>(())
    })
    .await??;
    Ok(())
}
