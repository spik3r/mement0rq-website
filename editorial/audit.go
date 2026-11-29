package main

import (
	"encoding/json"
	"fmt"
	"io"
	"os"

	validator "mement0rq.example/editorial/generated"
)

type jsonObject = map[string]json.RawMessage

// Audit inputs use JSON property names exactly, as in the site projector.
func decodeFact(fields jsonObject, name string, destination any) error {
	if raw, exists := fields[name]; exists {
		return json.Unmarshal(raw, destination)
	}
	return nil
}

func eligibleIDs(input io.Reader) ([]string, error) {
	var model jsonObject
	d := json.NewDecoder(input)
	if err := d.Decode(&model); err != nil {
		return nil, err
	}
	if err := d.Decode(new(any)); err != io.EOF {
		return nil, fmt.Errorf("expected exactly one site model")
	}
	var pages map[string]jsonObject
	if err := decodeFact(model, "pages", &pages); err != nil {
		return nil, err
	}
	var articles []jsonObject
	if err := decodeFact(model, "articles", &articles); err != nil {
		return nil, err
	}
	if pages == nil || articles == nil {
		return nil, fmt.Errorf("site model must contain pages and articles")
	}
	parents := make(map[string]string, len(pages))
	for id, fields := range pages {
		var parent string
		if err := decodeFact(fields, "parent", &parent); err != nil {
			return nil, err
		}
		parents[id] = parent
	}
	ids := []string{}
	for _, fields := range articles {
		var id, page, status string
		if err := decodeFact(fields, "id", &id); err != nil {
			return nil, err
		}
		if id == "" {
			return nil, fmt.Errorf("article id is required")
		}
		var reviewed any
		if err := decodeFact(fields, "page", &page); err != nil {
			return nil, err
		}
		if err := decodeFact(fields, "status", &status); err != nil {
			return nil, err
		}
		if err := decodeFact(fields, "editoriallyReviewed", &reviewed); err != nil {
			return nil, err
		}
		parent, exists := parents[page]
		if validator.Validate(map[string]any{
			"status":              status,
			"editoriallyReviewed": reviewed,
			"hasArticlePage":      exists && parent == "Blog",
		}) {
			ids = append(ids, id)
		}
	}
	return ids, nil
}

func main() {
	if len(os.Args) != 2 {
		fmt.Fprintln(os.Stderr, "usage: article-audit SITE_MODEL.json")
		os.Exit(2)
	}
	f, err := os.Open(os.Args[1])
	if err == nil {
		defer f.Close()
		var ids []string
		ids, err = eligibleIDs(f)
		if err == nil {
			err = json.NewEncoder(os.Stdout).Encode(ids)
		}
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
