import PageManager from "../theme/page-manager";

export default class ProductConfigurator extends PageManager {
  constructor(context) {
    super(context);
    this.accesstoken = context.credential;
  }

  onReady() {
    this.getVariants();
    this.getCategories();
  }

  getVariants() {
    fetch("/graphql", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.accesstoken}`,
      },
      body: JSON.stringify({
        query: `
            query {
                site {
                    featuredProducts {
                        edges {
                            node {
                                name
                                options {
                                    edges {
                                        node {
                                            displayName
                                            values {
                                                edges {
                                                    node {
                                                        label
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                                variants {
                                    edges {
                                        node {
                                            defaultImage {
                                                urlOriginal
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            `,
      }),
    })
      .then((response) => response.json())
      .then((data) => {
        const variants = data.data.site.featuredProducts.edges.map((edge) => {
          const colors = edge.node.options.edges
            .filter((optionEdge) => optionEdge.node.displayName === "Color")
            .flatMap((optionEdge) =>
              optionEdge.node.values.edges.map(
                (valueEdge) => valueEdge.node.label
              )
            );
          console.log("colors", colors);

          const images = edge.node.variants.edges.map((variantEdge, index) => ({
            color: colors[index]?.toLowerCase(),
            imageUrl: variantEdge.node.defaultImage?.urlOriginal,
          }));

          return {
            name: edge.node.name,
            colors,
            images,
          };
        });

        variants.forEach((variant) => {
          const cardBody = document.querySelector(
            `.card-body[data-product-name="${variant.name}"]`
          );
          if (cardBody) {
            const colorContainer = cardBody.querySelector(
              ".color-swatches-container"
            );
            if (colorContainer) {
              colorContainer.innerHTML = "";

              variant.colors.forEach((color, index) => {
                if (index < 3) {
                  const swatch = document.createElement("span");
                  swatch.classList.add("color-swatch");
                  swatch.style.backgroundColor = color.toLowerCase();
                  swatch.title = color;
                  swatch.setAttribute("data-color-name", color);
                  swatch.setAttribute("data-index", index);
                  colorContainer.appendChild(swatch);
                }
              });

              // Add "numbers more" if there are more colors
              if (variant.colors.length > 3) {
                const remainingCount = variant.colors.length - 3;
                const moreSwatches = document.createElement("span");
                moreSwatches.classList.add("more-swatches");
                moreSwatches.textContent = `+${remainingCount}`;

                colorContainer.appendChild(moreSwatches);
              }
            }
          }
        });

        const swatches = document.querySelectorAll(".color-swatch");
        swatches.forEach((swatch) => {
          swatch.addEventListener("click", function () {
            swatches.forEach((s) => s.classList.remove("active"));

            this.classList.add("active");

            const productName =
              this.closest(".card-body").getAttribute("data-product-name");
            const colorName =
              this.getAttribute("data-color-name").toLowerCase();

            const variant = variants.find((v) => v.name === productName);

            if (variant) {
              const correspondingImage = variant.images.find(
                (image) => image.color === colorName
              )?.imageUrl;

              const cardBody = this.closest(".card-body");
              const featuredCardContainer = cardBody.closest(
                ".featured-card-container"
              );
              const imageContainer =
                featuredCardContainer.querySelector(".image-container");

              if (imageContainer && correspondingImage) {
                const imageElement = imageContainer.querySelector(
                  ".card-img-container img"
                );

                if (imageElement) {
                  imageElement.src = correspondingImage;
                } else {
                  const newImageElement = document.createElement("img");
                  newImageElement.src = correspondingImage;
                  newImageElement.alt = `${variant.name} - ${colorName}`;
                  imageContainer.appendChild(newImageElement);
                }
              }
            }
          });
        });
      })
      .catch((error) => {
        console.error("Error fetching variants:", error);
      });
  }

  getCategories() {
    fetch("/graphql", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.accesstoken}`,
      },
      body: JSON.stringify({
        query: `
          query {
            site {
              categoryTree {
                name
                entityId
                children {
                  name
                  entityId
                  children {
                    name
                    entityId
                  }
                }
              }
            }
          }
        `,
      }),
    })
      .then((response) => response.json())
      .then((data) => {
        const categoryTree = data.data.site.categoryTree;

        if (!categoryTree || categoryTree.length === 0) {
          return;
        }

        // Get the container for appending columns
        const parentContainer = document.querySelector(
          ".filter-slider-col-container.cm-category-append-section"
        );
        if (!parentContainer) {
          return;
        }

        // Recursive function to fetch products for categories and subcategories
        const fetchProductsForCategory = (category, columnIndex) => {
          return fetch("/graphql", {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${this.accesstoken}`,
            },
            body: JSON.stringify({
              query: `
                query {
                  site {
                    category(entityId: ${category.entityId}) {
                      products {
                        edges {
                          node {
                            name
                            path
                            images {
                              edges {
                                node {
                                  urlOriginal
                                }
                              }
                            }
                            variants {
                              edges {
                                node {
                                  options {
                                    edges {
                                      node {
                                        displayName
                                        values {
                                          edges {
                                            node {
                                              label
                                            }
                                          }
                                        }
                                      }
                                    }
                                  }
                                  defaultImage {
                                    urlOriginal
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              `,
            }),
          })
            .then((response) => response.json())
            .then((categoryData) => {
              const products = categoryData.data.site.category.products.edges;

              if (products.length === 0) {
                return false;
              }

              // Create a new column for the current category
              const categoryColumn = document.createElement("div");
              categoryColumn.classList.add("scroll-image-column");
              categoryColumn.innerHTML = ` `;

              // Append product HTML to the column
              const productHTML = products
                .map((productEdge) => {
                  const product = productEdge.node;
                  const productName = product.name;
                  const productURL = product.path;

                  const productVariantImages = product.variants.edges.map(
                    (variantEdge) => {
                      const variantImage =
                        variantEdge.node.defaultImage?.urlOriginal ||
                        product.images.edges[0]?.node.urlOriginal ||
                        "";
                      const colorOption = variantEdge.node.options.edges.find(
                        (option) =>
                          option.node.displayName.toLowerCase() === "color"
                      );
                      const colorLabel =
                        colorOption?.node.values.edges[0]?.node.label.toLowerCase() ||
                        "default";

                      return { color: colorLabel, image: variantImage };
                    }
                  );

                  // Create a mapping of colors to their respective images
                  const imagesMapping = JSON.stringify(
                    productVariantImages.reduce((acc, { color, image }) => {
                      acc[color] = image;
                      return acc;
                    }, {})
                  );

                  const productImage = productVariantImages[0]?.image || "";

                  return `
                  <div class="scroll-image-container" data-images='${imagesMapping}' data-color="${productVariantImages
                    .map((item) => item.color)
                    .join(",")}">
                    <div class="filter-slider-product-image">
                      <div class="filter-slider-product-name">
                        <a href="${productURL}">${productName}</a>
                      </div>
                      <img src="${productImage}" alt="${productName}" class="product-image" />
                    </div>
                  </div>
                `;
                })
                .join("");

              categoryColumn.innerHTML += productHTML;
              parentContainer.appendChild(categoryColumn);

              // Event listener for hover to change image
              categoryColumn.addEventListener("mouseover", (event) => {
                if (event.currentTarget === categoryColumn) {
                  categoryColumn.style.animationPlayState = "paused";
                }
              });

              categoryColumn.addEventListener("mouseout", (event) => {
                if (event.currentTarget === categoryColumn) {
                  categoryColumn.style.animationPlayState = "running";
                }
              });

              // Recursively fetch products for subcategories
              if (category.children && category.children.length > 0) {
                const subcategoryPromises = category.children.map(
                  (childCategory) =>
                    fetchProductsForCategory(childCategory, columnIndex + 1)
                );

                return Promise.all(subcategoryPromises).then((results) => {
                  return results.some((hasProducts) => hasProducts);
                });
              }

              return true; // Current category has products
            })
            .catch((error) => {
              console.error(
                `Error processing category ${category.name}:`,
                error
              );
              return false;
            });
        };

        document.querySelectorAll(".color-filter").forEach((colorFilter) => {
          colorFilter.addEventListener("click", (event) => {
            const selectedColor = event.target
              .getAttribute("data-color")
              .toLowerCase();

            // Reset all filters to their default state
            document.querySelectorAll(".color-filter").forEach((filter) => {
              filter.classList.remove("selected");
              filter.style.color = ""; // Reset text color to default
              filter.style.backgroundColor = ""; // Reset background color
            });

            // Set the clicked filter's text color and background
            event.target.classList.add("selected");
            event.target.style.color = selectedColor; // Change text color to match the filter's color

            const allColumns = document.querySelectorAll(
              ".scroll-image-column"
            );
            allColumns.forEach((column) => {
              const productContainers = column.querySelectorAll(
                ".scroll-image-container"
              );

              productContainers.forEach((container) => {
                const containerColors =
                  container.getAttribute("data-color")?.split(",") || [];

                const isMatchingColor = containerColors.includes(selectedColor);

                console.log(
                  `Checking container color (${containerColors}) against selected color (${selectedColor}): ${isMatchingColor}`
                );

                if (isMatchingColor) {
                  container.style.display = "block";

                  // Update the image based on the selected color
                  const imagesMapping = JSON.parse(
                    container.getAttribute("data-images")
                  );
                  const newImageSrc =
                    imagesMapping[selectedColor] || imagesMapping["default"];

                  const imgElement = container.querySelector(".product-image");
                  if (imgElement) {
                    imgElement.src = newImageSrc;
                  }
                } else {
                  container.style.display = "none";
                }
              });
            });

            // Reinitialize Slick Slider if necessary
            const parentContainer = document.querySelector(
              ".filter-slider-col-container.cm-category-append-section"
            );
            if (typeof $ !== "undefined" && $.fn.slick) {
              $(parentContainer).slick("unslick");
              $(parentContainer).slick();
            } else {
              console.error("Slick Slider not found or not loaded.");
            }
          });
        });

        // Fetch products for main categories
        const categoryPromises = categoryTree.map((category, index) =>
          fetchProductsForCategory(category, index + 1)
        );

        Promise.all(categoryPromises).then(() => {
          // Reinitialize Slick Slider after content is added
          if (typeof $ !== "undefined" && $.fn.slick) {
            $(parentContainer).slick("unslick"); // Destroy previous instance if any
            $(parentContainer).slick(); // Reinitialize slider
          } else {
            console.error("Slick Slider not found or not loaded.");
          }

          // Select the blue color filter by default
          const blueColorFilter = document.querySelector(
            '.color-filter[data-color="Blue"]'
          );
          if (blueColorFilter) {
            blueColorFilter.click();
          }
        });
      })
      .catch((error) => {
        console.error("Error fetching category tree:", error);
      });
  }
}
