package main

import (
	"context"
	"fmt"
	"os"
	"time"

	gups "github.com/Zokiio/gups-code/packages/gups-sdk-go"
)

func run() error {
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	client, err := gups.Local(ctx, os.Getenv("GUPS_HOME"), gups.Options{Required: []string{"catalog.pages"}})
	if err != nil {
		return err
	}
	defer client.Close()
	var before *gups.Position
	for {
		page, err := client.Projects(ctx, before, 50)
		if err != nil {
			return err
		}
		for _, project := range page.Items {
			fmt.Println(project.ID, project.Name)
		}
		if page.NextBefore == nil {
			return nil
		}
		before = page.NextBefore
	}
}
func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
